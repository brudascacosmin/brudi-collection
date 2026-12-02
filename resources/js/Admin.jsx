import { useEffect, useState } from 'react';
import { FiArrowLeft } from 'react-icons/fi';
import { api, photo } from './api';

function StaffHeader({ children }) {
    return <header className="store-header">
        <a className="wordmark" href="/">Brudi Design</a>
        <nav aria-label="Staff navigation">
            <a href="/"><FiArrowLeft aria-hidden="true" /> Storefront</a>
            {children}
        </nav>
    </header>;
}

export function Login() {
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    async function signIn(event) {
        event.preventDefault();
        const credentials = Object.fromEntries(new FormData(event.currentTarget));
        setBusy(true);
        setError('');
        try {
            await api('/login', 'POST', credentials);
            location.assign('/admin');
        } catch (failure) {
            setError(failure.message);
            setBusy(false);
        }
    }

    return <div className="store-shell">
        <StaffHeader />
        <main className="info-page login-page">
            <h1>Staff login</h1>
            <form className="form" onSubmit={signIn}>
                <label>Email<input name="email" type="email" autoComplete="username" required maxLength={254} /></label>
                <label>Password<input name="password" type="password" autoComplete="current-password" required maxLength={72} /></label>
                {error && <p className="error" role="alert">{error}</p>}
                <button className="primary full" disabled={busy}>{busy ? 'Signing in…' : 'Login'}</button>
            </form>
        </main>
    </div>;
}

function InventoryRow({ product, variant }) {
    const [saved, setSaved] = useState(variant);
    const [stock, setStock] = useState(String(variant.stock));
    const [status, setStatus] = useState(null);
    const [busy, setBusy] = useState(false);
    const inputLabel = product.name + ', size ' + variant.size + ' stock';

    async function update(event) {
        event.preventDefault();
        setBusy(true);
        setStatus(null);
        try {
            const result = await api('/admin/variants/' + variant.id, 'PATCH', { stock: Number(stock), version: saved.version });
            setSaved(result);
            setStock(String(result.stock));
            setStatus({ message: 'Saved' });
        } catch (error) {
            if (error.status === 401 || error.status === 419) {
                location.assign('/login');
                return;
            }
            if (error.status === 409 && error.data.variant) {
                setSaved(error.data.variant);
                setStock(String(error.data.variant.stock));
            }
            setStatus({ error: true, message: error.message });
        } finally {
            setBusy(false);
        }
    }

    return <tr>
        <th scope="row">{variant.size}</th>
        <td>{saved.stock}</td>
        <td>
            <form className="stock-form" onSubmit={update}>
                <input aria-label={inputLabel} type="number" min="0" max="999999" step="1" required
                    value={stock} disabled={busy} onChange={(event) => {
                        setStock(event.target.value);
                        setStatus(null);
                    }} />
                <button className="primary" aria-label={'Save stock for ' + product.name + ', size ' + variant.size}
                    disabled={busy || stock.trim() === '' || Number(stock) === saved.stock}>{busy ? 'Saving…' : 'Save'}</button>
                {status && <span className={status.error ? 'error' : 'success'} role={status.error ? 'alert' : 'status'}>{status.message}</span>}
            </form>
        </td>
    </tr>;
}

export function Admin() {
    const [products, setProducts] = useState(null);
    const [error, setError] = useState('');
    const [logoutBusy, setLogoutBusy] = useState(false);
    const [logoutError, setLogoutError] = useState('');

    useEffect(() => {
        api('/admin/stock').then(setProducts).catch((failure) => {
            if (failure.status === 401) location.assign('/login');
            else setError(failure.message);
        });
    }, []);

    async function logout() {
        setLogoutBusy(true);
        setLogoutError('');
        try {
            await api('/logout', 'POST');
            location.assign('/');
        } catch (failure) {
            if (failure.status === 401 || failure.status === 419) location.assign('/login');
            else setLogoutError(failure.message);
            setLogoutBusy(false);
        }
    }

    return <div className="store-shell">
        <StaffHeader><button className="primary" disabled={logoutBusy} onClick={logout}>Log out</button></StaffHeader>
        <main className="admin-page">
            <h1>Inventory</h1>
            <p className="muted">Update the quantity available for each size.</p>
            {logoutError && <p className="error" role="alert">{logoutError}</p>}
            {error ? <p className="error" role="alert">{error}</p>
                : !products ? <p className="muted" role="status">Loading inventory…</p>
                : <div className="inventory">
                    {products.map((product) => <section key={product.id} className="inventory-product" aria-labelledby={'product-' + product.id}>
                        <div className="inventory-title">
                            <img src={photo(product.slug)} alt="" />
                            <h2 id={'product-' + product.id}>{product.name}</h2>
                        </div>
                        <table>
                            <thead><tr><th scope="col">Size</th><th scope="col">In stock</th><th scope="col">New quantity</th></tr></thead>
                            <tbody>{product.variants.map((variant) => <InventoryRow key={variant.id} product={product} variant={variant} />)}</tbody>
                        </table>
                    </section>)}
                </div>}
        </main>
    </div>;
}
