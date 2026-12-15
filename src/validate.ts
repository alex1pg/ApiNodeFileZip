import { randomUUID } from 'node:crypto';
import type { ExtractedJsonFile } from './services/zip.ts';
import type { Order, OrderStatus } from './tipi.ts';

export const NEW_ORDER_ID = '0';
export const MAX_ORDERS = 5000;
const MAX_ERRORS = 50;
const MAX_NAME_LENGTH = 50;

const STATUSES: readonly OrderStatus[] = ['Pending', 'Ready'];
const GUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface ValidationResult {
    orders: Order[];
    errors: string[];
}

export function validateImport(files: ExtractedJsonFile[]): ValidationResult {
    const orders: Order[] = [];
    const errors: string[] = [];
    const seenIds = new Map<string, string>();

    const fail = (message: string) => {
        if (errors.length < MAX_ERRORS) errors.push(message);
    };

    for (const { fileName, data } of files) {
        if (!Array.isArray(data)) {
            fail(`${fileName}: il contenuto deve essere un array di ordini`);
            continue;
        }

        data.forEach((item, index) => {
            const where = `${fileName} [${index}]`;

            if (typeof item !== 'object' || item === null || Array.isArray(item)) {
                fail(`${where}: ordine non valido (atteso un oggetto)`);
                return;
            }

            const { id, nome, status } = item as Record<string, unknown>;
            let valid = true;
            const reject = (message: string) => {
                valid = false;
                fail(`${where}: ${message}`);
            };

            let finalId = '';
            if (typeof id !== 'string' || id.trim() === '') {
                reject('"id" mancante o non è una stringa');
            } else if (id.trim() === NEW_ORDER_ID) {
                finalId = randomUUID();
            } else if (!GUID_RE.test(id.trim())) {
                reject(`"id" non valido: ${id}`);
            } else {
                finalId = id.trim().toLowerCase();
                const first = seenIds.get(finalId);
                if (first) {
                    reject(`"id" duplicato (già presente in ${first})`);
                } else {
                    seenIds.set(finalId, where);
                }
            }

            let finalName = '';
            if (typeof nome !== 'string' || nome.trim() === '') {
                reject('"nome" mancante o vuoto');
            } else if (nome.trim().length > MAX_NAME_LENGTH) {
                reject(`"nome" supera ${MAX_NAME_LENGTH} caratteri`);
            } else {
                finalName = nome.trim();
            }

            if (typeof status !== 'string' || !STATUSES.includes(status as OrderStatus)) {
                reject(`"status" deve essere uno di: ${STATUSES.join(', ')}`);
            }

            if (valid) {
                orders.push({ Id: finalId, Nome: finalName, Status: status as OrderStatus });
            }
        });
    }

    if (errors.length === 0 && orders.length === 0) {
        fail('Nessun ordine trovato nei file JSON');
    }
    if (orders.length > MAX_ORDERS) {
        fail(`Troppi ordini nell'importazione (max ${MAX_ORDERS})`);
    }

    return { orders, errors };
}