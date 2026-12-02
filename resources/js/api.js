export const categories = [
    ['t-shirts', 'T-shirts'], ['blouses', 'Blouses'], ['trousers', 'Trousers'], ['hoodies', 'Hoodies'],
];

const euro = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' });
export const money = (cents) => euro.format(cents / 100);
export const photo = (slug) => '/images/' + slug + '.jpg';

export async function api(path, method = 'GET', body) {
    const headers = { Accept: 'application/json' };
    if (method !== 'GET') {
        headers['Content-Type'] = 'application/json';
        headers['X-CSRF-TOKEN'] = document.querySelector('meta[name="csrf-token"]').content;
    }

    const response = await fetch('/api' + path, { method, headers, body: JSON.stringify(body) });
    if (response.status === 204) return null;

    const data = await response.json().catch(() => null);
    if (!response.ok) {
        const validationMessage = Object.values(data?.errors ?? {})[0]?.[0];
        const fallback = response.status === 419
            ? 'Your session expired. Refresh the page and try again.'
            : 'Something went wrong. Please try again.';
        const error = new Error(validationMessage ?? data?.message ?? fallback);
        error.status = response.status;
        error.data = data;
        throw error;
    }

    return data;
}
