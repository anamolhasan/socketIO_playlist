import { getCollection } from "../config/database.js";
import { 
    calculateTotals, 
    createOrderDocument, 
    generateOrderId, 
    validateOrder, 
    validateOrderData
} from "../utils/helper.js";

export const orderHandler = async (io, socket) => {
    console.log(`👤 User connected: ${socket.id}`);

    // ======================
    // CUSTOMER EVENTS
    // ======================

    // place order
    socket.on('placeOrder', async (data, callback)=> {
        try {
            console.log(`📝 Place order from: ${socket.id}`);

            const validation = validateOrderData(data);
            if(!validation.valid){
                return callback({success:false, message: validation.message});
            }

            const totals = calculateTotals(data.items);
            const orderId = generateOrderId();
            const order = createOrderDocument(data, orderId, totals);

            const ordersCollection = getCollection('orders');
            await ordersCollection.insertOne(orders)

            socket.join(`order_${orderId}`);
            socket.join('customers');

            io.to('admins').emit('newOrder', {order})

            callback({success: true, order})
            console.log(`✅ Order created: ${orderId}`);

        } catch (error) {
            console.error('❌ Place order error:', error);
            callback({ success: false, message: 'Failed to place order' });
        }
    })

    // Track Order
    socket.on('trackOrder', async (data, callback) => {
        try {
            const ordersCollection = getCollection('orders');
            const order = await ordersCollection.findOne({orderId:data.orderId});

            if(!order){
                return callback({success:false, message:'Order not found'});
            }

            socket.join(`order_${data.orderId}`);
            callback({success:true, order});
        } catch (error) {
            console.error('❌ Track order error:', error);
            callback({success:false, message:'Failed to load order'});
        }
    })

    // Cancel Order
    socket.on('cancelOrder', async(data, callback) => {
        try {
            const ordersCollection = getCollection('orders');
            const order = await ordersCollection.findOne({orderId:data.orderId});

            if(!order){
                return callback({success:false, message:'Order not found'});
            }

            if(!['pending', 'confirmed'].includes(order.status)){
                return callback({success:false, message:'Cannot cancel this order'});
            }

            await ordersCollection.updateOne(
                {orderId: data.orderId},
                {
                    $set:{status:'cancelled', updateAt: new Date()},
                    $push: {
                        statusHistory: {
                            status:'cancelled',
                            timestamp: new Date(),
                            by: socket.id,
                            note: data.reason || 'Cancelled by customer'
                        }
                    }
                }
            )

            io.to(`order_${data.orderId}`).emit('orderCancelled', {orderId:data.orderId});
            to.to('admins').emit('orderCancelled', {orderId: data.orderId, customerName: order.customerName});

            callback({success:true});
        } catch (error) {
            console.error('❌ Cancel order error', error);
            callback({success:false,  message:'Failed to cancel order'})
        }
    })

    // Get My Orders
    socket.on('getMyOrders', async (data, callback) => {
        try {
            const ordersCollection = getCollection('orders');
            const orders = await ordersCollection
                           .find({customerPhone: data.customerPhone})
                           .sort({createdAt: -1})
                           .limit(50)
                           .toArray();
            callback({success:true, orders})
        } catch (error) {
            console.error('❌ Get orders error:', error);
            callback({success:false, message:'Failed to load orders'})
        }
    })

    // ======================
    // ADMIN EVENTS
    // ======================


}

