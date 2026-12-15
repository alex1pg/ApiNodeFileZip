import sql from 'mssql'
import type { ConnectionPool } from 'mssql'
import { connectDatabase } from './db.ts';
import type { Order } from './tipi.ts';

interface OrderService {
    GetOrderById(id: string): Promise<Order | null>;
    CreateOrder(order: Order): Promise<Order>;
    UpdateOrderStatus(order: Order): Promise<Order>;
    GetOrders(limit: number, offset: number): Promise<Order[]>;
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
        }
    }
}