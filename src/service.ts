import sql from 'mssql'
import type { ConnectionPool } from 'mssql'
import { connectDatabase } from './db.ts';
import type { Order } from './tipi.ts';

export interface ImportSummary {
    created: number;
    updated: number;
}

interface OrderService {
    GetOrderById(id: string): Promise<Order | null>;
    CreateOrder(order: Order): Promise<Order>;
    UpdateOrderStatus(order: Order): Promise<Order>;
    GetOrders(limit: number, offset: number): Promise<Order[]>;
    ImportOrders(orders: Order[]): Promise<ImportSummary>;
}

async function withPool<T>(fn:(pool: ConnectionPool) => Promise<T>): Promise<T>{
    const pool = await connectDatabase();

    try{
        return await fn(pool);
    }
    finally{
        await pool.close();
    }
}

// Prima prova l'UPDATE; se non tocca righe l'ordine non esiste e lo inserisce.
// Restituisce created = 1 (inserito) oppure 0 (aggiornato).
const UPSERT_SQL = `
    UPDATE Orders SET Status = @Status, Nome = @Nome WHERE Id = @Id;
    IF @@ROWCOUNT = 0
    BEGIN
        INSERT INTO Orders (Id, Status, Nome) VALUES (@Id, @Status, @Nome);
        SELECT CAST(1 AS bit) AS created;
    END
    ELSE
        SELECT CAST(0 AS bit) AS created;
`;

export function Services() : OrderService{
    return{
        async GetOrderById(id: string): Promise<Order | null>{
            return withPool(async(pool) => {
                const result = await pool
                    .request()
                    .input('Id', sql.UniqueIdentifier, id)
                    .query('SELECT * FROM Orders WHERE Id = @Id');
                return result.recordset[0] || null;
            })
        },

        async CreateOrder(order: Order) {
            return withPool(async(pool) => {
                const result = await pool
                    .request()
                    .input('Id', sql.UniqueIdentifier, order.Id)
                    .input('Status', sql.NVarChar(7), order.status)
                    .input('Nome', sql.NVarChar(50), order.nome)
                    .query('INSERT INTO Orders (Id, Status, Nome) VALUES (@Id, @Status, @Nome)');
                return result.recordset[0]
            })
        },

        async UpdateOrderStatus(order: Order){
            return withPool(async(pool) => {
                const result = await pool
                    .request()
                    .input('Id', sql.UniqueIdentifier, order.Id)
                    .input('Status', sql.NVarChar(7), order.status)
                    .input('Nome', sql.NVarChar(50), order.nome)
                    .query('UPDATE Orders SET Status = @Status, Nome = @Nome WHERE Id = @Id');
                return result.recordset[0]
            })
        },

        async GetOrders(limit: number, offset:number): Promise<Order[]>{
            return withPool(async(pool) => {
                const result = await pool
                    .request()
                    .input('Limit', sql.Int, limit)
                    .input('Offset', sql.Int, offset)
                    .query('SELECT * FROM Orders ORDER BY Id OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY');
                return result.recordset
            })
        },

        // Importazione "tutto o niente": una sola transazione per tutti gli ordini.
        // Se uno qualsiasi fallisce viene fatto rollback e nel DB non resta nulla.
        async ImportOrders(orders: Order[]): Promise<ImportSummary>{
            return withPool(async(pool) => {
                const tx = new sql.Transaction(pool);
                // SERIALIZABLE: evita che due import concorrenti inseriscano lo stesso Id
                await tx.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);

                try {
                    let created = 0;
                    let updated = 0;

                    for (const order of orders) {
                        const result = await new sql.Request(tx)
                            .input('Id', sql.UniqueIdentifier, order.Id)
                            .input('Status', sql.NVarChar(7), order.status)
                            .input('Nome', sql.NVarChar(50), order.nome)
                            .query(UPSERT_SQL);

                        if (result.recordset[0].created) created++;
                        else updated++;
                    }

                    await tx.commit();
                    return { created, updated };
                } catch (error) {
                    try {
                        await tx.rollback();
                    } catch {
                        // transazione già chiusa dal driver: niente da fare
                    }
                    throw error;
                }
            })
        }
    }
}