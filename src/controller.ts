export async function importazione(request, reply){
    // 1. Prendo il file caricato
    const upload = await request.file();
    if (!upload) {
        return reply.status(400).send({ error: 'Nessun file caricato' });
    }
    const buffer = await upload.toBuffer();

    // 2. Apro lo ZIP
    let zip: AdmZip;
    try {
        zip = new AdmZip(buffer);
    } catch {
        return reply.status(400).send({ error: 'Archivio ZIP non valido' });
    }

    // 3. Leggo e deserializzo ogni file JSON
    const files: { fileName: string; data: unknown }[] = [];
    for (const entry of zip.getEntries()) {
        if (entry.isDirectory || !entry.entryName.endsWith('.json')) continue;
        try {
            const data = JSON.parse(entry.getData().toString('utf-8'));
            files.push({ fileName: entry.entryName, data });
        } catch {
            return reply.status(400).send({ error: `JSON non valido: ${entry.entryName}` });
        }
    }

    // 4. leggo i file JSON e invio i dati al server
    return { files };
}

export function esportazione(){

}