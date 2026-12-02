import { useEffect, useRef, useState } from 'react';
import { FiArrowRight, FiEye, FiShoppingCart, FiX } from 'react-icons/fi';
import { api, categories, money, photo } from './api';

const emptyCart = { items: [], count: 0, subtotal: 0 };

function CategoryLink({ value, label, active, select }) {
    const href = value === 'all' ? '/' : '/?category=' + value;
    return <a href={href} aria-current={active ? 'page' : undefined} onClick={select && ((event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        select(value);
    })}>{label}</a>;
}

function Footer() {
    return <footer className="store-footer">
        <a className="wordmark" href="/">Brudi Design</a>
        <div>
            <h2>Shop</h2>
            <ul className="footer-categories">
                {categories.map(([value, label]) => <li key={value}><CategoryLink value={value} label={label} /></li>)}
            </ul>
        </div>
        <div>
            <h2>Company</h2>
            <ul>
                <li><a href="/about">About Us <FiArrowRight aria-hidden="true" /></a></li>
                <li><a href="/contact">Contact</a></li>
            </ul>
        </div>
    </footer>;
}

function Dialog({ title, onClose, drawer = false, children }) {
    const ref = useRef(null);
    useEffect(() => {
        ref.current.showModal();
    }, []);

    return <dialog ref={ref} className={drawer ? 'dialog drawer' : 'dialog'} aria-label={title} onCancel={(event) => {
        event.preventDefault();
        onClose();
    }} onClick={(event) => {
        if (event.target === event.currentTarget) {
            const rect = event.currentTarget.getBoundingClientRect();
            if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
        }
    }}>
        <div className="dialog-heading">
            <h2>{title}</h2>
            <button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}><FiX /></button>
        </div>
        {children}
    </dialog>;
}

function QuickView({ product, cart, onClose, onAdd }) {
    const [selected, setSelected] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const variant = product.variants.find((option) => String(option.id) === selected);
    const inCart = (id) => cart.items.find((item) => item.id === id)?.quantity ?? 0;
    const available = (option) => option.stock > inCart(option.id) && inCart(option.id) < 99;

    async function add(event) {
        event.preventDefault();
        setBusy(true);
        setError('');
        try {
            await onAdd(variant.id, inCart(variant.id) + 1);
        } catch (failure) {
            setError(failure.message);
            setBusy(false);
        }
    }

    return <Dialog title={product.name} onClose={onClose}>
        <div className="quick-view">
            <img src={photo(product.slug)} alt={product.name + ' in ' + product.color} />
            <form onSubmit={add}>
                <p className="detail-price">{money(product.price)}</p>
                <p>{product.description}</p>
                <p className="muted">{product.color}</p>
                <label htmlFor="size">Size</label>
                <select id="size" value={selected} onChange={(event) => setSelected(event.target.value)} required>
                    <option value="">Select size</option>
                    {product.variants.map((option) => <option key={option.id} value={option.id} disabled={!available(option)}>
                        {option.size}{option.stock === 0 ? ' · Sold out' : !available(option) ? ' · Maximum in cart' : ''}
                    </option>)}
                </select>
                {error && <p className="error" role="alert">{error}</p>}
                <button className="primary full" disabled={!variant || !available(variant) || busy}>{busy ? 'Adding…' : 'Add to cart'}</button>
            </form>
        </div>
    </Dialog>;
}

function Cart({ cart, onClose, onChange, onPurchase, onRefresh }) {
    const [view, setView] = useState('cart');
    const [receipt, setReceipt] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    async function run(action) {
        setBusy(true);
        setError('');
        try {
            await action();
        } catch (failure) {
            setError(failure.message);
            if (failure.status === 422) onRefresh();
        } finally {
            setBusy(false);
        }
    }

    const canCheckout = cart.items.length > 0 && cart.items.every((item) => item.quantity <= item.stock);

    return <Dialog drawer title={{ cart: 'Your cart', checkout: 'Checkout', receipt: 'Order received' }[view]} onClose={onClose}>
        {error && <p className="error" role="alert">{error}</p>}
        {view === 'receipt' ? <div className="receipt">
            <p>Thank you for shopping with Brudi Design. Payment is due on delivery.</p>
            <p className="muted">Order reference</p>
            <p className="order-reference">{receipt.reference}</p>
            <p>Total <strong>{money(receipt.total)}</strong></p>
            <button className="primary" onClick={onClose}>Continue shopping</button>
        </div> : view === 'checkout' ? <form className="form" onSubmit={(event) => {
            event.preventDefault();
            const details = Object.fromEntries(new FormData(event.currentTarget));
            run(async () => {
                setReceipt(await api('/orders', 'POST', { ...details, reference: cart.reference }));
                setView('receipt');
                onPurchase();
            });
        }}>
            <button className="inline-button" type="button" disabled={busy} onClick={() => { setError(''); setView('cart'); }}>Back to cart</button>
            <label>Full name<input name="name" autoComplete="name" required maxLength={120} /></label>
            <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
            <label>Delivery address<textarea name="address" autoComplete="street-address" rows="3" required maxLength={800} /></label>
            <p className="muted">Payment on delivery</p>
            <div className="subtotal"><span>Total</span><strong>{money(cart.subtotal)}</strong></div>
            <button className="primary full" disabled={busy}>{busy ? 'Placing order…' : 'Place order'}</button>
        </form> : cart.items.length === 0 ? <div className="receipt">
            <p>Your cart is empty.</p>
            <button className="primary" onClick={onClose}>Continue shopping</button>
        </div> : <>
            <ul className="cart-items">
                {cart.items.map((item) => <li key={item.id}>
                    <img src={photo(item.slug)} alt="" />
                    <div className="cart-item">
                        <div className="cart-item-title"><strong>{item.name}</strong><span>{money(item.price * item.quantity)}</span></div>
                        <span className="muted">Size {item.size}</span>
                        {item.quantity > item.stock && <p className="error">Only {item.stock} available.</p>}
                        <div className="quantity-controls">
                            <button type="button" aria-label={'Decrease quantity of ' + item.name} disabled={busy || item.quantity <= 1 || item.stock === 0}
                                onClick={() => run(() => onChange(item.id, Math.min(item.quantity - 1, item.stock)))}>−</button>
                            <span>{item.quantity}</span>
                            <button type="button" aria-label={'Increase quantity of ' + item.name} disabled={busy || item.quantity >= Math.min(item.stock, 99)}
                                onClick={() => run(() => onChange(item.id, item.quantity + 1))}>+</button>
                            <button type="button" className="inline-button" disabled={busy} onClick={() => run(() => onChange(item.id, 0))}>Remove</button>
                        </div>
                    </div>
                </li>)}
            </ul>
            <div className="subtotal"><span>Subtotal</span><strong>{money(cart.subtotal)}</strong></div>
            <button className="primary full" disabled={!canCheckout || busy} onClick={() => { setView('checkout'); setError(''); }}>Checkout</button>
        </>}
    </Dialog>;
}

function Contact() {
    const [status, setStatus] = useState(null);
    const [busy, setBusy] = useState(false);

    async function submit(event) {
        event.preventDefault();
        const form = event.currentTarget;
        setBusy(true);
        setStatus(null);
        try {
            const result = await api('/contact', 'POST', Object.fromEntries(new FormData(form)));
            form.reset();
            setStatus({ message: result.message });
        } catch (error) {
            setStatus({ error: true, message: error.message });
        } finally {
            setBusy(false);
        }
    }

    return <main className="info-page" id="main">
        <h1>Contact</h1>
        <p>Have a question about sizing or an order? Send us a message.</p>
        <form className="form" onSubmit={submit}>
            <label>Name<input name="name" autoComplete="name" required maxLength={120} /></label>
            <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
            <label>Message<textarea name="message" rows="5" required maxLength={3000} /></label>
            {status && <p className={status.error ? 'error' : 'success'} role={status.error ? 'alert' : 'status'}>{status.message}</p>}
            <button className="primary" disabled={busy}>{busy ? 'Sending…' : 'Send message'}</button>
        </form>
    </main>;
}

function activeCategory() {
    const query = new URLSearchParams(location.search).get('category');
    return categories.some(([value]) => value === query) ? query : 'all';
}

export default function Store() {
    const page = location.pathname;
    const home = page === '/';
    const [category, setCategory] = useState(activeCategory);
    const [products, setProducts] = useState(null);
    const [cart, setCart] = useState(emptyCart);
    const [error, setError] = useState('');
    const [cartError, setCartError] = useState('');
    const [quickView, setQuickView] = useState(null);
    const [showCart, setShowCart] = useState(false);

    function loadProducts() {
        setError('');
        api('/products').then(setProducts).catch((failure) => setError(failure.message));
    }

    useEffect(() => {
        if (home) loadProducts();
        api('/cart').then(setCart).catch((failure) => setCartError(failure.message));
        const onPopState = () => setCategory(activeCategory());
        window.addEventListener('popstate', onPopState);
        return () => window.removeEventListener('popstate', onPopState);
    }, [home]);

    function select(value) {
        if (value !== category) history.pushState(null, '', value === 'all' ? '/' : '/?category=' + value);
        setCategory(value);
    }

    async function openCart() {
        setCartError('');
        try {
            setCart(await api('/cart'));
            setShowCart(true);
        } catch (failure) {
            setCartError(failure.message);
        }
    }

    async function changeQuantity(id, quantity) {
        setCart(await api('/cart/' + id, 'PUT', { quantity }));
    }

    return <div className="store-shell">
        <a className="skip-link" href="#main">Skip to content</a>
        <header className="store-header">
            <a className="wordmark" href="/">Brudi Design</a>
            <nav aria-label="Main navigation">
                <a href="/about">About Us</a>
                <a href="/contact">Contact</a>
                <a href="/login">Login</a>
                <button type="button" className="primary cart-trigger" onClick={openCart}><FiShoppingCart aria-hidden="true" /> Cart ({cart.count})</button>
            </nav>
        </header>
        {cartError && <p className="error" role="alert">{cartError}</p>}
        {home && <main id="main" className="catalog">
            <h1>Shop the collection</h1>
            <nav className="categories" aria-label="Product categories">
                {[['all', 'All'], ...categories].map(([value, label]) => <CategoryLink key={value}
                    value={value} label={label} active={category === value} select={select} />)}
            </nav>
            {error ? <div className="catalog-status"><p className="error" role="alert">{error}</p><button className="inline-button" onClick={loadProducts}>Try again</button></div>
                : !products ? <p className="catalog-status muted" role="status">Loading the collection…</p>
                : <div className="product-grid">
                    {products.filter((product) => category === 'all' || product.category === category).map((product) => <article className="product" key={product.id}>
                        <button className="product-photo" type="button" aria-label={'Quick view ' + product.name} onClick={() => setQuickView(product)}>
                            <img src={photo(product.slug)} alt={product.name + ' in ' + product.color} />
                            <span className="primary quick-label"><FiEye aria-hidden="true" /> Quick view</span>
                        </button>
                        <h2>{product.name}</h2>
                        <p>{money(product.price)}</p>
                    </article>)}
                </div>}
        </main>}
        {page === '/about' && <main className="info-page" id="main">
            <h1>About Us</h1>
            <p>Brudi Design is a clothing collection built around everyday pieces. Explore T-shirts, blouses, trousers, and hoodies designed to fit into the way you dress.</p>
            <a className="primary" href="/">Shop the collection <FiArrowRight aria-hidden="true" /></a>
        </main>}
        {page === '/contact' && <Contact />}
        <Footer />
        {quickView && <QuickView product={quickView} cart={cart} onClose={() => setQuickView(null)}
            onAdd={async (id, quantity) => {
                await changeQuantity(id, quantity);
                setQuickView(null);
                setShowCart(true);
            }} />}
        {showCart && <Cart cart={cart} onClose={() => setShowCart(false)} onChange={changeQuantity} onRefresh={() => api('/cart').then(setCart).catch(() => {})} onPurchase={() => {
            setCart(emptyCart);
            if (home) loadProducts();
        }} />}
    </div>;
}
