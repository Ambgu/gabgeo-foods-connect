import React, { useEffect, useMemo, useState } from 'react';
import { ShoppingBag, MapPin, Search, Plus, Minus, Bike, Store, X } from 'lucide-react';
import { supabase } from './supabase';

const cash = n => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(n);

export default function App() {
  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [cart, setCart] = useState([]);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const [checkout, setCheckout] = useState(false);
  const [delivery, setDelivery] = useState('GABGEO rider');
  const [msg, setMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', address: '' });
  const [vendorForm, setVendorForm] = useState({ businessName: '', contactName: '', phone: '', email: '', address: '', description: '' });
  const [vendorSending, setVendorSending] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadMeals() {
      if (!supabase) {
        if (active) { setLoadError('The menu connection is not configured yet.'); setLoading(false); }
        return;
      }
      const { data, error } = await supabase
        .from('menu_items')
        .select('id, name, description, category, price_kobo, image_url, vendor_id, vendors!inner(business_name, is_approved, is_open)')
        .eq('is_available', true)
        .eq('vendors.is_approved', true)
        .eq('vendors.is_open', true)
        .order('created_at', { ascending: false });
      if (!active) return;
      if (error) setLoadError('We could not load the live menu. Please refresh and try again.');
      else setMeals((data || []).map(item => ({
        id: item.id,
        name: item.name,
        vendor: item.vendors.business_name,
        category: item.category || 'Other',
        price: Math.round(item.price_kobo / 100),
        description: item.description || 'Freshly prepared by a neighbourhood food vendor.',
        image: item.image_url,
        emoji: '🍲'
      })));
      setLoading(false);
    }
    loadMeals();
    return () => { active = false; };
  }, []);

  const categories = useMemo(() => ['All', ...new Set(meals.map(m => m.category))], [meals]);
  const items = useMemo(() => meals.filter(m => (cat === 'All' || m.category === cat) && (m.name + ' ' + m.vendor).toLowerCase().includes(q.toLowerCase())), [meals, q, cat]);
  const total = cart.reduce((a, x) => a + x.price * x.qty, 0);
  const count = cart.reduce((a, x) => a + x.qty, 0);

  function add(meal) {
    setCart(old => {
      const found = old.find(x => x.id === meal.id);
      return found ? old.map(x => x.id === meal.id ? { ...x, qty: x.qty + 1 } : x) : [...old, { ...meal, qty: 1 }];
    });
    setMsg(meal.name + ' added to cart');
  }
  function qty(id, delta) {
    setCart(old => old.map(x => x.id === id ? { ...x, qty: x.qty + delta } : x).filter(x => x.qty > 0));
  }

  async function submit(e) {
    e.preventDefault();
    if (!supabase) { setMsg('Ordering is not configured yet. Please try again later.'); return; }
    if (!cart.length || sending) return;
    setSending(true);
    setMsg('');
    const { data, error } = await supabase.functions.invoke('create-order', {
      body: {
        name: form.name,
        phone: form.phone,
        address: form.address,
        deliveryMethod: delivery === 'Food vendor' ? 'vendor' : 'gabgeo_rider',
        items: cart.map(item => ({ id: item.id, quantity: item.qty }))
      }
    });
    setSending(false);
    if (error || !data?.success) {
      setMsg(data?.error || error?.message || 'We could not place your order. Please try again.');
      return;
    }
    setCart([]);
    setForm({ name: '', phone: '', address: '' });
    setCheckout(false);
    setMsg('Order ' + data.orderReference + ' received. GABGEO will contact you to confirm delivery.');
  }

  async function submitVendor(e) {
    e.preventDefault();
    if (!supabase || vendorSending) return;
    setVendorSending(true);
    setMsg('');
    try {
      const { data, error } = await supabase.functions.invoke('vendor-application', { body: vendorForm });
      if (error || !data?.success) {
        setMsg(data?.error || error?.message || 'We could not submit your application. Please try again.');
        return;
      }
      setVendorForm({ businessName: '', contactName: '', phone: '', email: '', address: '', description: '' });
      setMsg('Vendor application received. GABGEO will contact you after review.');
    } catch {
      setMsg('We could not submit your application. Please check your connection and try again.');
    } finally {
      setVendorSending(false);
    }
  }

  return <>
    <header>
      <a className="logo" href="#"><b>G</b><span>GABGEO <strong>FOOD CONNECT</strong><small>Good food, close to home.</small></span></a>
      <nav><a href="#food">Find food</a><a href="#vendors">For vendors</a><a href="#how">How it works</a></nav>
      <button onClick={() => setCheckout(true)} className="cart"><ShoppingBag size={18}/> Cart ({count})</button>
    </header>
    <main>
      <section className="hero">
        <label>NOW SERVING VICTORIA ISLAND</label>
        <h1>Your neighbourhood.<br/><em>Your favourite food.</em></h1>
        <p>Discover meals from nearby food vendors and get them delivered to your door.</p>
        <a className="button" href="#food">Explore food →</a>
        <div className="location"><MapPin size={16}/> Victoria Island, Lagos <span>·</span><Bike size={16}/> Flexible delivery</div>
        <div className="foodemoji">🍲</div>
      </section>
      <section className="features" id="how">
        <div><Store/><b>Local food vendors</b><small>Discover neighbourhood kitchens.</small></div>
        <div><Bike/><b>Two delivery options</b><small>Vendor delivery or GABGEO riders.</small></div>
        <div><ShoppingBag/><b>Easy ordering</b><small>Cash on delivery currently available.</small></div>
      </section>
      <section className="foods" id="food">
        <div className="heading"><div><label>MADE AROUND YOU</label><h2>Popular near you</h2><p>Live meals from approved Victoria Island vendors.</p></div>
          <div className="search"><Search size={18}/><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search meals or vendors"/></div>
        </div>
        <div className="chips">{categories.map(x => <button key={x} className={cat === x ? 'active' : ''} onClick={() => setCat(x)}>{x}</button>)}</div>
        {loading ? <p className="empty">Loading available meals…</p> : loadError ? <p className="empty">{loadError}</p> : items.length === 0 ? <p className="empty">No approved meals are listed yet. Check back soon as GABGEO onboards local food vendors.</p> :
          <div className="grid">{items.map(m => <article key={m.id}>
            <div className="photo">{m.image ? <img src={m.image} alt={m.name}/> : <span>{m.emoji}</span>}<small>LOCAL FAVOURITE</small></div>
            <div className="card"><label>{m.vendor}</label><h3>{m.name}</h3><p>{m.description}</p><div className="price"><b>{cash(m.price)}</b><button onClick={() => add(m)} aria-label={'Add ' + m.name + ' to cart'}><Plus/></button></div></div>
          </article>)}</div>}
      </section>
      <section className="vendor" id="vendors">
        <div><label>ARE YOU A FOOD SELLER?</label><h2>Bring your kitchen to more customers.</h2><p>Apply to join GABGEO FOOD CONNECT in Victoria Island. Every application is reviewed before a vendor or menu is published.</p></div>
        <form className="vendor-form" onSubmit={submitVendor}>
          <h3>Vendor registration</h3>
          <input required minLength="2" maxLength="120" placeholder="Business / restaurant name" value={vendorForm.businessName} onChange={e => setVendorForm({ ...vendorForm, businessName: e.target.value })}/>
          <input required minLength="2" maxLength="100" placeholder="Contact person's full name" value={vendorForm.contactName} onChange={e => setVendorForm({ ...vendorForm, contactName: e.target.value })}/>
          <input required minLength="7" maxLength="20" type="tel" placeholder="Phone number" value={vendorForm.phone} onChange={e => setVendorForm({ ...vendorForm, phone: e.target.value })}/>
          <input required type="email" maxLength="254" placeholder="Email address" value={vendorForm.email} onChange={e => setVendorForm({ ...vendorForm, email: e.target.value })}/>
          <input required minLength="5" maxLength="300" placeholder="Business address in Victoria Island" value={vendorForm.address} onChange={e => setVendorForm({ ...vendorForm, address: e.target.value })}/>
          <textarea maxLength="1000" placeholder="Tell us about your food business (optional)" value={vendorForm.description} onChange={e => setVendorForm({ ...vendorForm, description: e.target.value })}/>
          <button className="button wide" disabled={vendorSending}>{vendorSending ? 'Submitting application…' : 'Submit vendor application'}</button>
          <small>Submitting this form sends your details to GABGEO for review. Your shop will not appear publicly until approved.</small>
        </form>
      </section>
    </main>
    <footer><b>GABGEO FOOD CONNECT</b><p>Neighbourhood food ordering · Victoria Island, Lagos</p><small>Only approved vendor listings and current menu prices are shown.</small></footer>
    {checkout && <div className="shade" onClick={() => setCheckout(false)}><aside onClick={e => e.stopPropagation()}>
      <button className="close" onClick={() => setCheckout(false)}><X/></button><h2>Your shopping cart</h2>
      {!cart.length ? <p>Your cart is empty.</p> : <>
        {cart.map(x => <div className="line" key={x.id}><span>{x.name}<small>{cash(x.price)} each</small></span><div><button onClick={() => qty(x.id, -1)}><Minus size={14}/></button> {x.qty} <button onClick={() => qty(x.id, 1)}><Plus size={14}/></button></div></div>)}
        <div className="sum"><b>Food subtotal</b><b>{cash(total)}</b></div>
        <form onSubmit={submit}><h3>Delivery details</h3>
          <input required minLength="2" maxLength="100" placeholder="Full name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}/>
          <input required minLength="7" maxLength="20" type="tel" placeholder="Phone number" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })}/>
          <textarea required minLength="8" maxLength="500" placeholder="Delivery address in Victoria Island" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })}/>
          <h3>Delivery arranged by</h3>
          {['GABGEO rider', 'Food vendor'].map(x => <label className="radio" key={x}><input type="radio" checked={delivery === x} onChange={() => setDelivery(x)}/>{x}</label>)}
          <h3>Payment method</h3><label className="radio"><input type="radio" checked readOnly/>Cash on delivery</label>
          <p className="payment-note">Bank transfer and card payments will be added after payment integration is completed.</p>
          <button className="button wide" disabled={sending}>{sending ? 'Submitting order…' : 'Place order · ' + cash(total)}</button>
        </form>
      </>}
    </aside></div>}
    {msg && <button className="toast" onClick={() => setMsg('')}>{msg}　×</button>}
  </>;
}
