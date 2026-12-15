import AdmZip from 'adm-zip';

export class ZipError extends Error {
    statusCode: number;
    constructor(message: string, statusCode = 400) {
        super(message);
        this.statusCode = statusCode;
    }
}

export interface ExtractedJsonFile {
    fileName: string;
    data: unknown;
}

const MAX_ENTRIES = 50;
const MAX_FILE_SIZE = 2 * 1024 * 1024;    // 2 MB decompressi per file
const MAX_TOTAL_SIZE = 10 * 1024 * 1024;  // 10 MB decompressi in totale

// Un vero ZIP inizia con i byte "PK\x03\x04"
const isZip = (b: Buffer) =>
    b.length >= 4 && b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04;

export function readJsonFromZip(buffer: Buffer): ExtractedJsonFile[] {
    if (!isZip(buffer)) {
        throw new ZipError('Il file non è un archivio ZIP valido');
    }

    let entries;
    try {
        entries = new AdmZip(buffer).getEntries();
    } catch {
        throw new ZipError('Archivio ZIP corrotto');
    }

    if (entries.length > MAX_ENTRIES) {
        throw new ZipError(`Troppi file nell'archivio (max ${MAX_ENTRIES})`, 413);
    }

    const result: ExtractedJsonFile[] = [];
    let totalSize = 0;

    for (const entry of entries) {
        const name = entry.entryName;

        if (entry.isDirectory || name.startsWith('__MACOSX') || !name.toLowerCase().endsWith('.json')) {
            continue;
        }
        if (name.includes('..') || name.startsWith('/') || name.includes('\\')) {
            throw new ZipError(`Nome file non sicuro: ${name}`);
        }

        // Controllo la dimensione PRIMA di decomprimere (protezione zip bomb)
        const size = entry.header.size;
        totalSize += size;
        if (size > MAX_FILE_SIZE || totalSize > MAX_TOTAL_SIZE) {
            throw new ZipError('Contenuto decompresso troppo grande', 413);
        }

        let raw: string;
        try {
            raw = entry.getData().toString('utf8');
        } catch {
            throw new ZipError(`Impossibile leggere il file: ${name}`);
        }

        try {
            result.push({ fileName: name, data: JSON.parse(raw) });
        } catch {
            throw new ZipError(`JSON non valido nel file: ${name}`, 422);
        }
    }

    if (result.length === 0) {
        throw new ZipError('Nessun file JSON trovato nell\'archivio', 422);
    }
    return result;
}