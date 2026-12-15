import sql,{ConnectionPool} from 'mssql';
import { connectDatabase } from './db';
import type { Order } from './tipi';

async function withPool<T>(fn:(pool: ConnectionPool) => Promise<T>): Promise<T>{
    const pool = await connectDatabase();

    try{
        return await fn(pool);
    }
    finally{
        await pool.close();
    }
}

export async function Services() : /*TODO : definete tipo*/any{
    return{
        async GetOrderById(id: string): Promise<Order | null>{
            throw new Error('Not implemented');
        },

        async CreateOrder(order: Order) {
            return withPool(async(pool) => {
                const result = await pool
                    .request()
                    .input('Id', sql.UniqueIdentifier, order.Id)
                    .input('Status', sql.NVarChar(7), order.status)
                    .query('INSERT INTO Orders (Id, Status) VALUES (@Id, @Status)');
            })
        },

        async UpdateOrderStatus(order: Order){
            throw new Error('Not implemented');
        },

        async GetOrders(limit: number, offset:number): Promise<Order[]>{
            throw new Error('Not implemented');
        }
    }
}