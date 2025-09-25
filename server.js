import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import cors from 'cors';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
mongoose.connect(process.env.MONGO_URI)
  .then(()=>console.log('✅ Connected to MongoDB'))
  .catch(e=>console.error('DB Err', e));

// Schemas
const userSchema = new mongoose.Schema({
  email: {type:String, unique:true},
  password: String,
  plan: {type:String, default:'free'}, // free, monthly, yearly
  storeId: {type: mongoose.Schema.Types.ObjectId, ref: 'Store'}
});
const storeSchema = new mongoose.Schema({
  owner: {type: mongoose.Schema.Types.ObjectId, ref:'User'},
  name: String,
  locale: {type:String, default:'en'}
});
const productSchema = new mongoose.Schema({
  store: {type: mongoose.Schema.Types.ObjectId, ref:'Store'},
  title: String,
  description: String,
  price: Number,
  createdAt: {type:Date, default:Date.now}
});

const User = mongoose.model('User', userSchema);
const Store = mongoose.model('Store', storeSchema);
const Product = mongoose.model('Product', productSchema);

// Helpers
function generateToken(user){ return jwt.sign({id:user._id, email:user.email}, process.env.JWT_SECRET, {expiresIn:'7d'}); }
async function authMiddleware(req,res,next){
  const header = req.headers.authorization;
  if(!header) return res.status(401).json({error:'No token'});
  const token = header.split(' ')[1];
  try{
    const data = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(data.id);
    next();
  }catch(e){ return res.status(401).json({error:'Invalid token'}); }
}

// Routes
app.post('/api/register', async (req,res)=>{
  const {email,password,storeName,locale='en'} = req.body;
  if(!email || !password || !storeName) return res.status(400).json({error:'email,password,storeName required'});
  const hashed = await bcrypt.hash(password, 10);
  try{
    const user = new User({email, password: hashed});
    await user.save();
    const store = new Store({owner:user._id, name:storeName, locale});
    await store.save();
    user.storeId = store._id;
    await user.save();
    const token = generateToken(user);
    res.json({user:{email:user.email,plan:user.plan,store:{id:store._id,name:store.name}}, token});
  }catch(e){
    console.error(e);
    res.status(400).json({error:'Registration failed'});
  }
});

app.post('/api/login', async (req,res)=>{
  const {email,password} = req.body;
  if(!email||!password) return res.status(400).json({error:'email+password required'});
  const user = await User.findOne({email});
  if(!user) return res.status(400).json({error:'Invalid credentials'});
  const ok = await bcrypt.compare(password, user.password);
  if(!ok) return res.status(400).json({error:'Invalid credentials'});
  const store = await Store.findById(user.storeId);
  const token = generateToken(user);
  res.json({user:{email:user.email,plan:user.plan,store:{id:store._id,name:store.name}}, token});
});

// Change plan (called after payment success)
app.post('/api/change-plan', authMiddleware, async (req,res)=>{
  const {plan} = req.body;
  if(!['free','monthly','yearly'].includes(plan)) return res.status(400).json({error:'Invalid plan'});
  req.user.plan = plan;
  await req.user.save();
  res.json({message:'Plan updated', plan:req.user.plan});
});

// Products CRUD (enforce product limits by plan)
app.post('/api/products', authMiddleware, async (req,res)=>{
  const {title,description,price} = req.body;
  const store = await Store.findById(req.user.storeId);
  if(!store) return res.status(400).json({error:'Store not found'});
  // check limits
  const count = await Product.countDocuments({store:store._id});
  const planLimits = {free:5, monthly:15, yearly:99999};
  const limit = planLimits[req.user.plan] ?? 5;
  if(count >= limit) return res.status(400).json({error:'Product limit reached for your plan'});
  const p = new Product({store:store._id, title, description, price});
  await p.save();
  res.json({product:p});
});

app.get('/api/products', authMiddleware, async (req,res)=>{
  const store = await Store.findById(req.user.storeId);
  const products = await Product.find({store:store._id}).sort('-createdAt');
  res.json({products});
});

app.put('/api/products/:id', authMiddleware, async (req,res)=>{
  const p = await Product.findById(req.params.id);
  if(!p) return res.status(404).json({error:'Not found'});
  if(String(p.store) !== String(req.user.storeId)) return res.status(403).json({error:'Forbidden'});
  Object.assign(p, req.body);
  await p.save();
  res.json({product:p});
});

app.delete('/api/products/:id', authMiddleware, async (req,res)=>{
  const p = await Product.findById(req.params.id);
  if(!p) return res.status(404).json({error:'Not found'});
  if(String(p.store) !== String(req.user.storeId)) return res.status(403).json({error:'Forbidden'});
  await p.deleteOne();
  res.json({message:'Deleted'});
});

// Payment placeholders (you'll connect your PayPal/Stripe keys)
app.post('/api/create-paypal-order', authMiddleware, async (req,res)=>{
  // Placeholder: in production, call PayPal API to create order and return approval link
  return res.json({mockApprovalUrl:'https://www.paypal.com/checkoutnow?token=MOCKTOKEN'});
});
app.post('/api/create-stripe-session', authMiddleware, async (req,res)=>{
  // Placeholder: in production, call Stripe to create Checkout session and return session.url
  return res.json({mockSessionUrl:'https://checkout.stripe.com/pay/MOCK_SESSION'});
});

app.listen(PORT, ()=>console.log('🚀 Backend running on port', PORT));
