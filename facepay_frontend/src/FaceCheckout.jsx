import React, { useRef, useState } from 'react';
import Webcam from 'react-webcam';
import axios from 'axios';
import { Camera, CheckCircle, AlertCircle, Loader2, ArrowLeft } from 'lucide-react';

const dataURLtoFile = (dataurl, filename) => {
    let arr = dataurl.split(','), mime = arr[0].match(/:(.*?);/)[1],
        bstr = atob(arr[1]), n = bstr.length, u8arr = new Uint8Array(n);
    while(n--){ u8arr[n] = bstr.charCodeAt(n); }
    return new File([u8arr], filename, {type:mime});
}

// Notice we are passing props in here now!
export default function FaceCheckout({ totalAmount, category, onCancel, onSuccess }) {
    const webcamRef = useRef(null);
    const [status, setStatus] = useState('idle'); 
    const [receipt, setReceipt] = useState(null);
    const [errorMessage, setErrorMessage] = useState("");

    const handleCheckout = async () => {
        setStatus('processing');
        const imageSrc = webcamRef.current.getScreenshot();
        if (!imageSrc) {
            setErrorMessage("Could not access webcam.");
            setStatus('error');
            return;
        }

        const imageFile = dataURLtoFile(imageSrc, 'checkout_photo.jpg');
        const formData = new FormData();
        formData.append('file', imageFile);
        formData.append('amount', totalAmount);
        formData.append('category', category);
        formData.append('vendor_id', "CAFETERIA-POS-01");

        try {
            const response = await axios.post('http://localhost:8000/transactions/face-checkout', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setReceipt(response.data);
            setStatus('success');
        } catch (error) {
            setErrorMessage(error.response?.data?.detail || "Connection to server failed.");
            setStatus('error');
        }
    };

    return (
        <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#111827', color: 'white' }}>
            
            {/* Header with Back Button */}
            <div style={{ padding: '20px 40px', borderBottom: '1px solid #374151', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button onClick={onCancel} style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '16px' }}>
                    <ArrowLeft size={20} /> Back to Order
                </button>
                <h2 style={{ margin: 0 }}>Amount Due: <span style={{ color: '#10b981' }}>${totalAmount.toFixed(2)}</span></h2>
            </div>

            {/* Main Scanner Area */}
            <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '40px' }}>
                
                {status === 'idle' || status === 'processing' ? (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', maxWidth: '600px', width: '100%' }}>
                        <div style={{ width: '100%', overflow: 'hidden', borderRadius: '16px', border: '4px solid #374151', position: 'relative' }}>
                            <Webcam audio={false} ref={webcamRef} screenshotFormat="image/jpeg" width="100%" videoConstraints={{ facingMode: "user" }} />
                            {/* Scanning overlay UI */}
                            <div style={{ position: 'absolute', top: '10%', left: '10%', right: '10%', bottom: '10%', border: '2px dashed rgba(255,255,255,0.5)', borderRadius: '50%' }}></div>
                        </div>
                        
                        <button 
                            onClick={handleCheckout}
                            disabled={status === 'processing'}
                            style={{ 
                                marginTop: '40px', padding: '20px 60px', borderRadius: '50px', fontSize: '20px', fontWeight: 'bold',
                                backgroundColor: status === 'processing' ? '#374151' : '#3b82f6', color: 'white', border: 'none', cursor: status === 'processing' ? 'wait' : 'pointer',
                                display: 'flex', alignItems: 'center', gap: '15px', boxShadow: '0 10px 25px rgba(59, 130, 246, 0.5)'
                            }}>
                            {status === 'processing' ? <Loader2 size={28} className="lucide-spin" style={{ animation: 'spin 2s linear infinite' }} /> : <Camera size={28} />}
                            {status === 'processing' ? 'Analyzing Identity...' : 'Scan Face to Pay'}
                        </button>
                    </div>
                ) : null}

                {/* Success Screen */}
                {status === 'success' && receipt && (
                    <div style={{ textAlign: 'center', maxWidth: '500px', backgroundColor: '#1f2937', padding: '50px', borderRadius: '24px', border: '2px solid #10b981' }}>
                        <CheckCircle size={80} color="#10b981" style={{ marginBottom: '20px' }} />
                        <h1 style={{ color: '#10b981', margin: '0 0 10px 0' }}>Approved!</h1>
                        <h2 style={{ color: 'white', margin: '0 0 30px 0' }}>Welcome, {receipt.employee_name}</h2>
                        
                        <div style={{ backgroundColor: '#111827', padding: '20px', borderRadius: '12px', textAlign: 'left', marginBottom: '30px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                                <span style={{ color: '#9ca3af' }}>Amount Paid:</span>
                                <span style={{ fontWeight: 'bold' }}>${receipt.amount_deducted.toFixed(2)}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ color: '#9ca3af' }}>Remaining {category} Balance:</span>
                                <span style={{ fontWeight: 'bold' }}>${receipt.remaining_balance.toFixed(2)}</span>
                            </div>
                        </div>

                        <button onClick={onSuccess} style={{ width: '100%', padding: '15px', backgroundColor: '#374151', color: 'white', border: 'none', borderRadius: '8px', fontSize: '18px', cursor: 'pointer' }}>
                            Next Customer
                        </button>
                    </div>
                )}

                {/* Error Screen */}
                {status === 'error' && (
                    <div style={{ textAlign: 'center', maxWidth: '500px', backgroundColor: '#1f2937', padding: '50px', borderRadius: '24px', border: '2px solid #ef4444' }}>
                        <AlertCircle size={80} color="#ef4444" style={{ marginBottom: '20px' }} />
                        <h1 style={{ color: '#ef4444', margin: '0 0 20px 0' }}>Payment Declined</h1>
                        <p style={{ fontSize: '18px', color: '#d1d5db', marginBottom: '40px' }}>{errorMessage}</p>
                        
                        <div style={{ display: 'flex', gap: '20px' }}>
                            <button onClick={() => setStatus('idle')} style={{ flex: 1, padding: '15px', backgroundColor: '#3b82f6', color: 'white', border: 'none', borderRadius: '8px', fontSize: '18px', cursor: 'pointer' }}>
                                Try Again
                            </button>
                            <button onClick={onCancel} style={{ flex: 1, padding: '15px', backgroundColor: '#374151', color: 'white', border: 'none', borderRadius: '8px', fontSize: '18px', cursor: 'pointer' }}>
                                Cancel Order
                            </button>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
}