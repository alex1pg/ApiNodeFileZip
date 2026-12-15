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

export function Services() : OrderService{
    return{
        async GetOrderById(id: string): Promise<Order | null>{
            return withPool(async(pool) => {
                const getOrderQuery = await pool
                    .request()
                    .input('Id', sql.UniqueIdentifier, id)
                    .query('SELECT * FROM Orders WHERE Id = @Id');
                return getOrderQuery.recordset[0] || null;
            })
        },

        async CreateOrder(order: Order) {
            return withPool(async(pool) => {
                const createQuery = await pool
                    .request()
                    .input('Id', sql.UniqueIdentifier, order.Id)
                    .input('Status', sql.NVarChar(7), order.Status)
                    .input('Nome', sql.NVarChar(50), order.Nome)
                    .query('INSERT INTO Orders (Id, Status, Nome) VALUES (@Id, @Status, @Nome)');
                return createQuery.recordset[0]
            })
        },

        async UpdateOrderStatus(order: Order){
            return withPool(async(pool) => {
                const updateQuery = await pool
                    .request()
                    .input('Id', sql.UniqueIdentifier, order.Id)
                    .input('Status', sql.NVarChar(7), order.Status)
                    .input('Nome', sql.NVarChar(50), order.Nome)
                    .query('UPDATE Orders SET Status = @Status, Nome = @Nome WHERE Id = @Id');
                return updateQuery.recordset[0]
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

        async ImportOrders(orders: Order[]): Promise<ImportSummary> {
            return withPool(async (pool) => {
                const tx = new sql.Transaction(pool);
                await tx.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);

                try {
                    let created = 0;
                    let updated = 0;

                    for (const order of orders) {
                        const existing = await tx.request()
                            .input('Id', sql.UniqueIdentifier, order.Id)
                            .query('SELECT 1 FROM Orders WITH (UPDLOCK, HOLDLOCK) WHERE Id = @Id');

                        if (existing.recordset.length === 0) {
                            await tx.request()
                                .input('Id', sql.UniqueIdentifier, order.Id)
                                .input('Status', sql.NVarChar(7), order.Status)
                                .input('Nome', sql.NVarChar(50), order.Nome)
                                .query('INSERT INTO Orders (Id, Status, Nome) VALUES (@Id, @Status, @Nome)');
                            created++;
                        } else {
                            await tx.request()
                                .input('Id', sql.UniqueIdentifier, order.Id)
                                .input('Status', sql.NVarChar(7), order.Status)
                                .input('Nome', sql.NVarChar(50), order.Nome)
                                .query('UPDATE Orders SET Status = @Status, Nome = @Nome WHERE Id = @Id');
                            updated++;
                        }
                    }

                    await tx.commit();
                    return { created, updated };
                } catch (error) {
                    try {
                        await tx.rollback();
                    } catch {
                    }
                    throw error;
                }
            });
        }
    }
}