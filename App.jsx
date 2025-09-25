import React, {useState, useEffect} from 'react';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000';

function t(eng, ar, lang){ return lang==='ar' ? ar : eng }

export default function App(){
  const [lang,setLang] = useState('en');
  const [token,setToken] = useState(localStorage.getItem('token')||'');
  const [user,setUser] = useState(null);
  const [form, setForm] = useState({email:'',password:'',storeName:''});
  const [products, setProducts] = useState([]);
  const [newProduct, setNewProduct] = useState({title:'',description:'',price:0});

  useEffect(()=>{ if(token) fetchProfile(); },[token]);

  async function register(){
    try{
      const res = await axios.post(API_BASE + '/api/register', form);
      const tkn = res.data.token;
      localStorage.setItem('token', tkn);
      setToken(tkn);
    }catch(e){ alert('Register failed'); console.error(e) }
  }
  async function login(){
    try{
      const res = await axios.post(API_BASE + '/api/login', {email:form.email,password:form.password});
      const tkn = res.data.token;
      localStorage.setItem('token', tkn);
      setToken(tkn);
    }catch(e){ alert('Login failed'); console.error(e) }
  }
  async function fetchProfile(){
    try{
      const res = await axios.get(API_BASE + '/api/products', {headers:{Authorization:'Bearer ' + token}});
      setProducts(res.data.products || []);
      // simple call to get user info (token contains email). We don't have an endpoint so show token email
      // For display, decode token minimally:
      const payload = JSON.parse(atob(token.split('.')[1]));
      setUser({email:payload.email, plan: payload.plan || 'free'});
    }catch(e){ console.error(e) }
  }

  async function addProduct(){
    try{
      await axios.post(API_BASE + '/api/products', newProduct, {headers:{Authorization:'Bearer ' + token}});
      setNewProduct({title:'',description:'',price:0});
      fetchProfile();
    }catch(e){ alert('Add product failed: ' + (e.response?.data?.error||'')); console.error(e) }
  }

  async function changePlan(plan){
    try{
      await axios.post(API_BASE + '/api/change-plan', {plan}, {headers:{Authorization:'Bearer ' + token}});
      alert(t('Plan updated','تم تحديث الخطة',lang));
    }catch(e){ alert('Plan change failed'); console.error(e) }
  }

  async function startPay(payType){
    try{
      if(payType==='paypal'){
        const res = await axios.post(API_BASE + '/api/create-paypal-order', {}, {headers:{Authorization:'Bearer ' + token}});
        window.open(res.data.mockApprovalUrl, '_blank');
      }else{
        const res = await axios.post(API_BASE + '/api/create-stripe-session', {}, {headers:{Authorization:'Bearer ' + token}});
        window.open(res.data.mockSessionUrl, '_blank');
      }
    }catch(e){ alert('Payment start failed'); console.error(e) }
  }

  if(!token) return (
    <div className="container">
      <div className="header">
        <h2>SaaS Stores</h2>
        <div>
          <button className="btn lang-toggle" onClick={()=>setLang(lang==='en'?'ar':'en')}>{lang==='en'?'عربي':'EN'}</button>
        </div>
      </div>
      <div style={{marginTop:20}}>
        <h3>{t('Create account','انشئ حساب',lang)}</h3>
        <input className="input" placeholder={t('Email','الايميل',lang)} value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/>
        <div style={{height:8}}/>
        <input className="input" placeholder={t('Password','كلمة السر',lang)} type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/>
        <div style={{height:8}}/>
        <input className="input" placeholder={t('Store name','اسم المتجر',lang)} value={form.storeName} onChange={e=>setForm({...form,storeName:e.target.value})}/>
        <div style={{height:12}}/>
        <button className="btn" onClick={register}>{t('Register','تسجيل',lang)}</button>
        <div style={{height:8}}/>
        <button className="btn" onClick={login}>{t('Login','دخول',lang)}</button>
      </div>
    </div>
  );

  // Dashboard
  return (
    <div className="container">
      <div className="header">
        <div>
          <h3>{t('Dashboard','لوحة التحكم',lang)}</h3>
          <div className="small">{t('User','المستخدم',lang)}: {user?.email}</div>
        </div>
        <div>
          <button className="btn" onClick={()=>{localStorage.removeItem('token'); setToken(''); setUser(null);}}>{t('Logout','خروج',lang)}</button>
          <button className="btn lang-toggle" onClick={()=>setLang(lang==='en'?'ar':'en')}>{lang==='en'?'عربي':'EN'}</button>
        </div>
      </div>

      <div className="card">
        <strong>{t('Current plan','الخطة الحالية',lang)}:</strong> <span className="small">{user?.plan || 'free'}</span>
        <div style={{marginTop:8}}>
          <button className="btn" onClick={()=>changePlan('free')}>{t('Free (5 products)','مجاني (5 منتجات)',lang)}</button>
          <button className="btn" style={{marginLeft:8}} onClick={()=>startPay('paypal')}>{t('PayPal Upgrade','ترقية PayPal',lang)}</button>
          <button className="btn" style={{marginLeft:8}} onClick={()=>startPay('stripe')}>{t('Card (Visa) Upgrade','ترقية ببطاقة',lang)}</button>
        </div>
      </div>

      <div className="card">
        <h4>{t('Products','المنتجات',lang)}</h4>
        <div style={{marginTop:8}}>
          <input className="input" placeholder={t('Title','عنوان',lang)} value={newProduct.title} onChange={e=>setNewProduct({...newProduct,title:e.target.value})}/>
          <div style={{height:8}}/>
          <input className="input" placeholder={t('Description','الوصف',lang)} value={newProduct.description} onChange={e=>setNewProduct({...newProduct,description:e.target.value})}/>
          <div style={{height:8}}/>
          <input className="input" placeholder={t('Price','السعر',lang)} value={newProduct.price} onChange={e=>setNewProduct({...newProduct,price:parseFloat(e.target.value||0)})}/>
          <div style={{height:8}}/>
          <button className="btn" onClick={addProduct}>{t('Add product','اضف منتج',lang)}</button>
        </div>

        <div style={{marginTop:12}}>
          {products.length===0 && <div className="small">{t('No products yet','لا توجد منتجات',lang)}</div>}
          {products.map(p=>(
            <div className="product" key={p._id}>
              <div>
                <div><strong>{p.title}</strong></div>
                <div className="small">{p.description}</div>
              </div>
              <div>
                <div className="small">{p.price} USD</div>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
