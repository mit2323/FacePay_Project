import React, { useState, useEffect, useRef } from 'react';
import Webcam from 'react-webcam';
import axios from 'axios';
import { Users, Receipt, PlusCircle, ArrowLeft, UserPlus, Camera, Loader2 } from 'lucide-react';

// Helper to convert base64 image to a File object
const dataURLtoFile = (dataurl, filename) => {
    let arr = dataurl.split(','), mime = arr[0].match(/:(.*?);/)[1],
        bstr = atob(arr[1]), n = bstr.length, u8arr = new Uint8Array(n);
    while(n--){ u8arr[n] = bstr.charCodeAt(n); }
    return new File([u8arr], filename, {type:mime});
}

export default function AdminDashboard({ onBackToPOS }) {
    const [activeTab, setActiveTab] = useState('employees'); // 'employees', 'transactions', 'onboard'
    const [users, setUsers] = useState([]);
    const [transactions, setTransactions] = useState([]);
    
    // Top-up State
    const [selectedUser, setSelectedUser] = useState(null);
    const [topupAmount, setTopupAmount] = useState('');
    const [topupCategory, setTopupCategory] = useState('meal');

    // Onboarding State
    const webcamRef = useRef(null);
    const [newEmpId, setNewEmpId] = useState('');
    const [newName, setNewName] = useState('');
    const [newRole, setNewRole] = useState('Student');
    const [isRegistering, setIsRegistering] = useState(false);
    const [onboardMessage, setOnboardMessage] = useState({ text: '', type: '' });

    useEffect(() => {
        if (activeTab === 'employees') fetchUsers();
        if (activeTab === 'transactions') fetchTransactions();
    }, [activeTab]);

    const fetchUsers = async () => {
        try {
            const res = await axios.get('http://localhost:8000/admin/users');
            setUsers(res.data);
        } catch (err) { console.error("Failed to fetch users"); }
    };

    const fetchTransactions = async () => {
        try {
            const res = await axios.get('http://localhost:8000/admin/transactions');
            setTransactions(res.data);
        } catch (err) { console.error("Failed to fetch transactions"); }
    };

    const handleTopUp = async (e) => {
        e.preventDefault();
        try {
            await axios.post(`http://localhost:8000/wallets/${selectedUser.id}/topup`, {
                amount: parseFloat(topupAmount),
                category: topupCategory
            });
            alert("Funds added successfully!");
            setSelectedUser(null);
            setTopupAmount('');
            fetchUsers();
        } catch (error) {
            alert("Top-up failed.");
        }
    };

    const handleRegisterUser = async (e) => {
        e.preventDefault();
        setIsRegistering(true);
        setOnboardMessage({ text: '', type: '' });

        const imageSrc = webcamRef.current.getScreenshot();
        if (!imageSrc) {
            setOnboardMessage({ text: 'Failed to capture webcam image.', type: 'error' });
            setIsRegistering(false);
            return;
        }

        const imageFile = dataURLtoFile(imageSrc, 'registration.jpg');
        const formData = new FormData();
        formData.append('employee_id', newEmpId);
        formData.append('name', newName);
        formData.append('role', newRole);
        formData.append('file', imageFile);

        try {
            await axios.post('http://localhost:8000/users/', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setOnboardMessage({ text: 'User successfully registered! 512D Vector saved.', type: 'success' });
            setNewEmpId('');
            setNewName('');
            setNewRole('Student');
        } catch (error) {
            setOnboardMessage({ text: error.response?.data?.detail || 'Registration failed.', type: 'error' });
        } finally {
            setIsRegistering(false);
        }
    };

    return (
        <div style={{ padding: '40px', fontFamily: 'sans-serif', maxWidth: '1200px', margin: '0 auto' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                <div>
                    <h1 style={{ margin: 0, color: '#1f2937' }}>Admin Portal</h1>
                    <p style={{ color: '#6b7280' }}>Manage wallets, audit transactions, and onboard personnel.</p>
                </div>
                <button onClick={onBackToPOS} style={{ padding: '10px 20px', backgroundColor: '#374151', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <ArrowLeft size={18} /> Exit Admin
                </button>
            </div>

            {/* Navigation Tabs */}
            <div style={{ display: 'flex', gap: '30px', marginBottom: '30px', borderBottom: '2px solid #e5e7eb', paddingBottom: '10px' }}>
                <button onClick={() => setActiveTab('employees')} style={{ background: 'none', border: 'none', fontSize: '18px', fontWeight: 'bold', color: activeTab === 'employees' ? '#3b82f6' : '#9ca3af', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Users size={20} /> Directory & Wallets
                </button>
                <button onClick={() => setActiveTab('transactions')} style={{ background: 'none', border: 'none', fontSize: '18px', fontWeight: 'bold', color: activeTab === 'transactions' ? '#3b82f6' : '#9ca3af', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Receipt size={20} /> Transaction Ledger
                </button>
                <button onClick={() => setActiveTab('onboard')} style={{ background: 'none', border: 'none', fontSize: '18px', fontWeight: 'bold', color: activeTab === 'onboard' ? '#10b981' : '#9ca3af', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <UserPlus size={20} /> Onboard New User
                </button>
            </div>

            {/* Employees Tab */}
            {activeTab === 'employees' && (
                <div style={{ background: 'white', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead style={{ backgroundColor: '#f3f4f6', color: '#374151' }}>
                            <tr>
                                <th style={{ padding: '15px' }}>ID</th>
                                <th style={{ padding: '15px' }}>Name</th>
                                <th style={{ padding: '15px' }}>Role</th>
                                <th style={{ padding: '15px' }}>Meal Balance</th>
                                <th style={{ padding: '15px' }}>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map(u => (
                                <tr key={u.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                                    <td style={{ padding: '15px', color: '#6b7280' }}>{u.employee_id}</td>
                                    <td style={{ padding: '15px', fontWeight: 'bold' }}>{u.name}</td>
                                    <td style={{ padding: '15px' }}>{u.role}</td>
                                    <td style={{ padding: '15px', color: '#10b981', fontWeight: 'bold' }}>${u.meal_credits.toFixed(2)}</td>
                                    <td style={{ padding: '15px' }}>
                                        <button onClick={() => setSelectedUser(u)} style={{ padding: '8px 12px', backgroundColor: '#10b981', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                            <PlusCircle size={16} /> Top-Up
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Transactions Tab */}
            {activeTab === 'transactions' && (
                <div style={{ background: 'white', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead style={{ backgroundColor: '#f3f4f6', color: '#374151' }}>
                            <tr>
                                <th style={{ padding: '15px' }}>Timestamp</th>
                                <th style={{ padding: '15px' }}>User</th>
                                <th style={{ padding: '15px' }}>Category</th>
                                <th style={{ padding: '15px' }}>Amount</th>
                                <th style={{ padding: '15px' }}>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {transactions.map(t => (
                                <tr key={t.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                                    <td style={{ padding: '15px', color: '#6b7280' }}>{new Date(t.timestamp).toLocaleString()}</td>
                                    <td style={{ padding: '15px', fontWeight: 'bold' }}>{t.employee_name}</td>
                                    <td style={{ padding: '15px', textTransform: 'capitalize' }}>{t.category}</td>
                                    <td style={{ padding: '15px', color: '#ef4444', fontWeight: 'bold' }}>-${t.amount.toFixed(2)}</td>
                                    <td style={{ padding: '15px' }}><span style={{ backgroundColor: '#d1fae5', color: '#065f46', padding: '4px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold' }}>{t.status}</span></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Onboard User Tab */}
            {activeTab === 'onboard' && (
                <div style={{ display: 'flex', gap: '30px', background: 'white', padding: '30px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
                    
                    {/* Left: Input Form */}
                    <div style={{ flex: 1 }}>
                        <h2 style={{ marginTop: 0, color: '#1f2937' }}>New User Profile</h2>
                        <form onSubmit={handleRegisterUser} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                            <div>
                                <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px' }}>System ID</label>
                                <input type="text" required placeholder="e.g., EMP-105 or STU-202" value={newEmpId} onChange={(e) => setNewEmpId(e.target.value)} style={{ width: '100%', padding: '12px', borderRadius: '6px', border: '1px solid #d1d5db', boxSizing: 'border-box' }} />
                            </div>
                            <div>
                                <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px' }}>Full Name</label>
                                <input type="text" required placeholder="John Doe" value={newName} onChange={(e) => setNewName(e.target.value)} style={{ width: '100%', padding: '12px', borderRadius: '6px', border: '1px solid #d1d5db', boxSizing: 'border-box' }} />
                            </div>
                            <div>
                                <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px' }}>Role</label>
                                <select value={newRole} onChange={(e) => setNewRole(e.target.value)} style={{ width: '100%', padding: '12px', borderRadius: '6px', border: '1px solid #d1d5db', boxSizing: 'border-box' }}>
                                    <option value="Student">Student</option>
                                    <option value="Faculty">Faculty</option>
                                    <option value="Staff">Staff</option>
                                </select>
                            </div>
                            
                            {onboardMessage.text && (
                                <div style={{ padding: '12px', borderRadius: '6px', backgroundColor: onboardMessage.type === 'error' ? '#fee2e2' : '#d1fae5', color: onboardMessage.type === 'error' ? '#991b1b' : '#065f46', fontWeight: 'bold' }}>
                                    {onboardMessage.text}
                                </div>
                            )}

                            <button type="submit" disabled={isRegistering} style={{ marginTop: '10px', padding: '15px', backgroundColor: isRegistering ? '#9ca3af' : '#10b981', color: 'white', border: 'none', borderRadius: '8px', fontSize: '16px', fontWeight: 'bold', cursor: isRegistering ? 'wait' : 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px' }}>
                                {isRegistering ? <Loader2 size={20} className="lucide-spin" style={{ animation: 'spin 2s linear infinite' }} /> : <Camera size={20} />}
                                {isRegistering ? 'Extracting Face Vector...' : 'Capture & Register User'}
                            </button>
                        </form>
                    </div>

                    {/* Right: Registration Webcam */}
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#f3f4f6', borderRadius: '12px', padding: '20px' }}>
                        <h3 style={{ margin: '0 0 15px 0', color: '#4b5563' }}>Look directly at the camera</h3>
                        <div style={{ width: '100%', maxWidth: '400px', overflow: 'hidden', borderRadius: '12px', border: '4px solid #1f2937' }}>
                            <Webcam 
                                audio={false} 
                                ref={webcamRef} 
                                screenshotFormat="image/jpeg" 
                                width="100%" 
                                videoConstraints={{ facingMode: "user" }}
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* Top-up Modal (Same as before) */}
            {selectedUser && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                    <div style={{ backgroundColor: 'white', padding: '30px', borderRadius: '12px', width: '400px' }}>
                        <h2 style={{ marginTop: 0 }}>Add Funds: {selectedUser.name}</h2>
                        <form onSubmit={handleTopUp} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                            <div>
                                <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px' }}>Amount ($)</label>
                                <input type="number" step="0.01" required value={topupAmount} onChange={(e) => setTopupAmount(e.target.value)} style={{ width: '100%', padding: '10px', fontSize: '16px', borderRadius: '6px', border: '1px solid #d1d5db', boxSizing: 'border-box' }} />
                            </div>
                            <div>
                                <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px' }}>Wallet Category</label>
                                <select value={topupCategory} onChange={(e) => setTopupCategory(e.target.value)} style={{ width: '100%', padding: '10px', fontSize: '16px', borderRadius: '6px', border: '1px solid #d1d5db', boxSizing: 'border-box' }}>
                                    <option value="meal">Meal Credits</option>
                                    <option value="wellness">Wellness Credits</option>
                                    <option value="beverage">Beverage Credits</option>
                                </select>
                            </div>
                            <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                                <button type="button" onClick={() => setSelectedUser(null)} style={{ flex: 1, padding: '12px', backgroundColor: '#e5e7eb', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>Cancel</button>
                                <button type="submit" style={{ flex: 1, padding: '12px', backgroundColor: '#10b981', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>Confirm Top-up</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}