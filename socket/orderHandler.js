import { getCollection } from "../config/database";
import { calculateTotals, createOrderDocument, generateOrderId, validateOrder } from "../utils/helper";

export const orderHandler = async (io, socket) => {
    console.log('a user connected', socket.id);

    // emit -> trigger -> on -> listen

    // place order
    socket.on('placeOrder', async (data, callback)=> {
        try {
            console.log(`Placed order from ${socket.id}`)
            const validation = validateOrder(data);
            if(!validation.valid){
                return callback({success:false, message: validation.message});
            }
            const totals = calculateTotals(data.items);
            const orderId = generateOrderId();
            const order = createOrderDocument(data, orderId, totals);

            const ordersCollection = getCollection('orders');
            await ordersCollection.insertOne(orders)

            socket.join(`order-${orderId}`);
            socket.join('customers');

            io.to('admins').emit('newOrder', {order})

            callback({success: true, order})
            console.log(`${orderId}`)
            
        } catch (error) {
            console.log(error)
            callback({success:false, message:'Failed to Failed to place order...'})
        }
    })
}