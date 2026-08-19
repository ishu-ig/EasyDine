import React, { useEffect, useState } from 'react'
import imageValidator from '../FormValidators/imageValidator'
import formValidator from '../FormValidators/formValidator'
import { useNavigate, Link } from 'react-router-dom'
import NotLoggedInModal from '../Components/NoLoggedInModel'

export default function UpdateProfilePage() {
    let [data, setData] = useState({
        name: "",
        phone: "",
        pic: ""
    })
    let [errorMessage, setErrorMessage] = useState({
        name: "",
        phone: "",
        pic: ""
    })
    let [show, setShow] = useState(false)
    let [previewUrl, setPreviewUrl] = useState(null)
    let [isSaving, setIsSaving] = useState(false)
    let [defaultAddress, setDefaultAddress] = useState(null)
    let [loadingAddress, setLoadingAddress] = useState(true)
    let [loginModal, setLoginModal] = useState({ visible: false, message: "" })
    let navigate = useNavigate()

    function getInputData(e) {
        let name = e.target.name
        let value = e.target.files ? e.target.files[0] : e.target.value

        if (e.target.files && e.target.files[0]) {
            setPreviewUrl(URL.createObjectURL(e.target.files[0]))
        }

        if (name !== "active") {
            setErrorMessage((old) => ({
                ...old,
                [name]: e.target.files ? imageValidator(e) : formValidator(e)
            }))
        }
        setData((old) => ({ ...old, [name]: value }))
    }

   async function postData(e) {
        e.preventDefault()
        let error = Object.values(errorMessage).find((x) => x !== "")
        if (error) {
            setShow(true)
            return
        }

        if (!data._id) {
            alert("Profile hasn't finished loading yet — please wait a moment and try again.")
            return
        }

        setIsSaving(true)
        try {
            let formData = new FormData()
            formData.append("_id", data._id)
            formData.append("name", data.name)
            formData.append("phone", data.phone)
            // Only append pic if it's an actual new File — appending the
            // existing URL string back would send a bogus "file" field
            // to the upload middleware and could overwrite a working pic
            // with garbage.
            if (data.pic instanceof File) {
                formData.append("pic", data.pic)
            }

            let response = await fetch(`${process.env.REACT_APP_BACKEND_SERVER}/api/user/${data._id}`, {
                method: "PUT",
                headers: { "authorization": localStorage.getItem("token") },
                body: formData
            })
            response = await response.json()
            if (response.result === "Done") navigate("/profile")
            else alert(response.reason || "Something Went Wrong")
        } catch (error) {
            alert("Internal Server Error")
        } finally {
            setIsSaving(false)
        }
    }

    useEffect(() => {
        const userId = localStorage.getItem("userid")
        const token = localStorage.getItem("token")

        if (!userId || !token) {
            setLoginModal({
                visible: true,
                message: "Log in to edit your profile.",
            })
            setLoadingAddress(false)
            return
        }

        (async () => {
            try {
                let response = await fetch(`${process.env.REACT_APP_BACKEND_SERVER}/api/user/${userId}`, {
                    method: "GET",
                    headers: {
                        'content-type': 'application/json',
                        "authorization": token
                    },
                })
                response = await response.json()
                if (response.result === "Done") {
                    setData(response.data)
                    if (response.data.pic) {
                        setPreviewUrl(response.data.pic)
                    }
                } else {
                    setLoginModal({
                        visible: true,
                        message: "Your session has expired. Please log in again.",
                    })
                }
            } catch (error) {
                console.error("Failed to load profile:", error)
            }
        })()

        ;(async () => {
            try {
                let response = await fetch(`${process.env.REACT_APP_BACKEND_SERVER}/api/address/user/${userId}`, {
                    headers: { authorization: token }
                })
                response = await response.json()
                if (response.result === "Done") {
                    const found = (response.data || []).find((a) => a.isDefault)
                    setDefaultAddress(found || null)
                }
            } catch (error) {
                // Non-fatal — the profile form still works without this.
            } finally {
                setLoadingAddress(false)
            }
        })()
    }, [])
    return (
        <>
         <NotLoggedInModal
                visible={loginModal.visible}
                message={loginModal.message}
                navigate={navigate}
                onClose={() => setLoginModal({ visible: false, message: "" })}
            />
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;600&family=DM+Sans:wght@300;400;500&display=swap');

                :root {
                    --cream: #faf7f2;
                    --warm-white: #f5f0e8;
                    --sand: #e8ddd0;
                    --caramel: #c9a87c;
                    --espresso: #3d2b1f;
                    --charcoal: #2c2c2c;
                    --muted: #8a7a70;
                    --error: #c0392b;
                    --success: #2d6a4f;
                }

                .up-page {
                    min-height: 100vh;
                    background: var(--cream);
                    font-family: 'DM Sans', sans-serif;
                    padding: 60px 20px;
                }

                .up-hero {
                    text-align: center;
                    margin-bottom: 48px;
                }

                .up-hero h1 {
                    font-family: 'Cormorant Garamond', serif;
                    font-size: clamp(2.2rem, 5vw, 3.5rem);
                    font-weight: 300;
                    color: var(--espresso);
                    letter-spacing: 0.04em;
                    margin: 0 0 8px;
                }

                .up-hero-line {
                    width: 60px;
                    height: 2px;
                    background: var(--caramel);
                    margin: 0 auto;
                }

                .up-card {
                    max-width: 820px;
                    margin: 0 auto;
                    background: #fff;
                    border-radius: 4px;
                    border: 1px solid var(--sand);
                    overflow: hidden;
                    box-shadow: 0 12px 60px rgba(61,43,31,0.08);
                }

                .up-card-header {
                    background: var(--espresso);
                    padding: 28px 40px;
                    display: flex;
                    align-items: center;
                    gap: 20px;
                }

                .up-avatar-wrap {
                    position: relative;
                    flex-shrink: 0;
                }

                .up-avatar {
                    width: 72px;
                    height: 72px;
                    border-radius: 50%;
                    object-fit: cover;
                    border: 3px solid var(--caramel);
                    display: block;
                }

                .up-avatar-placeholder {
                    width: 72px;
                    height: 72px;
                    border-radius: 50%;
                    background: rgba(201,168,124,0.2);
                    border: 2px dashed var(--caramel);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 28px;
                    color: var(--caramel);
                }

                .up-card-header-text h2 {
                    font-family: 'Cormorant Garamond', serif;
                    font-size: 1.6rem;
                    font-weight: 400;
                    color: #fff;
                    margin: 0 0 4px;
                    letter-spacing: 0.03em;
                }

                .up-card-header-text p {
                    color: var(--caramel);
                    font-size: 0.82rem;
                    letter-spacing: 0.08em;
                    text-transform: uppercase;
                    margin: 0;
                }

                .up-form-body {
                    padding: 40px;
                }

                .up-section-label {
                    font-size: 0.7rem;
                    letter-spacing: 0.14em;
                    text-transform: uppercase;
                    color: var(--caramel);
                    font-weight: 500;
                    margin-bottom: 20px;
                    padding-bottom: 10px;
                    border-bottom: 1px solid var(--sand);
                }

                .up-grid-2 {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 20px;
                }

                @media (max-width: 600px) {
                    .up-grid-2 { grid-template-columns: 1fr; }
                    .up-card-header { padding: 24px; }
                    .up-form-body { padding: 24px; }
                }

                .up-field {
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                    margin-bottom: 20px;
                }

                .up-field label {
                    font-size: 0.78rem;
                    letter-spacing: 0.06em;
                    text-transform: uppercase;
                    color: var(--muted);
                    font-weight: 500;
                }

                .up-input {
                    padding: 12px 16px;
                    border: 1px solid var(--sand);
                    border-radius: 2px;
                    background: var(--warm-white);
                    font-family: 'DM Sans', sans-serif;
                    font-size: 0.95rem;
                    color: var(--charcoal);
                    transition: border-color 0.2s, box-shadow 0.2s, background 0.2s;
                    outline: none;
                    width: 100%;
                    box-sizing: border-box;
                }

                .up-input:focus {
                    border-color: var(--caramel);
                    background: #fff;
                    box-shadow: 0 0 0 3px rgba(201,168,124,0.15);
                }

                .up-input.error {
                    border-color: var(--error);
                    background: #fff5f5;
                }

                .up-input-error {
                    font-size: 0.78rem;
                    color: var(--error);
                    margin-top: 2px;
                }

                .up-file-label {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 12px 16px;
                    border: 1px dashed var(--caramel);
                    border-radius: 2px;
                    background: rgba(201,168,124,0.05);
                    cursor: pointer;
                    transition: background 0.2s;
                    font-size: 0.88rem;
                    color: var(--muted);
                }

                .up-file-label:hover {
                    background: rgba(201,168,124,0.12);
                }

                .up-file-input {
                    display: none;
                }

                .up-divider {
                    height: 1px;
                    background: var(--sand);
                    margin: 32px 0;
                }

                .up-input:disabled {
                    background: var(--sand);
                    color: var(--muted);
                    cursor: not-allowed;
                    opacity: 0.85;
                }

                .up-default-address {
                    border: 1px solid var(--sand);
                    border-radius: 2px;
                    padding: 14px 18px;
                    margin-bottom: 12px;
                    background: #fff;
                }

                .up-default-address-top {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    margin-bottom: 4px;
                }

                .up-default-address-label {
                    font-weight: 600;
                    font-size: 0.88rem;
                    color: var(--espresso);
                }

                .up-default-address-badge {
                    font-size: 0.65rem;
                    font-weight: 700;
                    letter-spacing: 0.06em;
                    text-transform: uppercase;
                    color: var(--espresso);
                    background: rgba(201,168,124,0.25);
                    padding: 2px 8px;
                    border-radius: 50px;
                }

                .up-default-address-text {
                    margin: 0;
                    font-size: 0.85rem;
                    color: var(--muted);
                    line-height: 1.4;
                }

                .up-address-cta {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 16px;
                    padding: 18px 20px;
                    border: 1px solid var(--sand);
                    border-radius: 2px;
                    background: var(--warm-white);
                    margin-bottom: 8px;
                }

                .up-address-cta-text p:first-child {
                    font-size: 0.9rem;
                    color: var(--charcoal);
                    font-weight: 500;
                    margin: 0 0 2px;
                }

                .up-address-cta-text p:last-child {
                    font-size: 0.8rem;
                    color: var(--muted);
                    margin: 0;
                }

                .up-address-cta-link {
                    flex-shrink: 0;
                    padding: 10px 18px;
                    border: 1px solid var(--espresso);
                    border-radius: 2px;
                    color: var(--espresso);
                    font-size: 0.78rem;
                    letter-spacing: 0.06em;
                    text-transform: uppercase;
                    text-decoration: none;
                    transition: background 0.2s, color 0.2s;
                    white-space: nowrap;
                }

                .up-address-cta-link:hover {
                    background: var(--espresso);
                    color: #fff;
                }

                .up-btn {
                    width: 100%;
                    padding: 15px;
                    background: var(--espresso);
                    color: #fff;
                    border: none;
                    border-radius: 2px;
                    font-family: 'DM Sans', sans-serif;
                    font-size: 0.85rem;
                    letter-spacing: 0.12em;
                    text-transform: uppercase;
                    font-weight: 500;
                    cursor: pointer;
                    transition: background 0.25s, transform 0.15s;
                    margin-top: 8px;
                }

                .up-btn:hover:not(:disabled) {
                    background: #5a3d2b;
                    transform: translateY(-1px);
                }

                .up-btn:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                }

                .up-btn-inner {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 10px;
                }

                .up-spinner {
                    width: 16px;
                    height: 16px;
                    border: 2px solid rgba(255,255,255,0.3);
                    border-top-color: #fff;
                    border-radius: 50%;
                    animation: spin 0.7s linear infinite;
                }

                @keyframes spin { to { transform: rotate(360deg); } }
            `}</style>

            <div className="up-page">
                <div className="up-hero">
                    <h1>My Profile</h1>
                    <div className="up-hero-line"></div>
                </div>

                <div className="up-card">
                    <div className="up-card-header">
                        <div className="up-avatar-wrap">
                            {previewUrl
                                ? <img src={previewUrl} alt="avatar" className="up-avatar" />
                                : <div className="up-avatar-placeholder">&#9998;</div>
                            }
                        </div>
                        <div className="up-card-header-text">
                            <h2>{data.name || "Your Name"}</h2>
                            <p>Account Details</p>
                        </div>
                    </div>

                    <div className="up-form-body">
                        <form onSubmit={postData}>

                            {/* Personal Info */}
                            <p className="up-section-label">Personal Information</p>
                            <div className="up-grid-2">
                                <div className="up-field">
                                    <label>Full Name</label>
                                    <input
                                        type="text"
                                        name="name"
                                        value={data.name}
                                        onChange={getInputData}
                                        placeholder="Your full name"
                                        className={`up-input ${show && errorMessage.name ? 'error' : ''}`}
                                    />
                                    {show && errorMessage.name && <span className="up-input-error">{errorMessage.name}</span>}
                                </div>
                                <div className="up-field">
                                    <label>Contact Number</label>
                                    <input
                                        type="number"
                                        name="phone"
                                        value={data.phone}
                                        onChange={getInputData}
                                        placeholder="10-digit mobile number"
                                        className={`up-input ${show && errorMessage.phone ? 'error' : ''}`}
                                    />
                                    {show && errorMessage.phone && <span className="up-input-error">{errorMessage.phone}</span>}
                                </div>
                            </div>

                            <div className="up-grid-2">
                                <div className="up-field">
                                    <label>Username</label>
                                    <input
                                        type="text"
                                        value={data.username || ""}
                                        disabled
                                        className="up-input"
                                    />
                                </div>
                                <div className="up-field">
                                    <label>Email Address</label>
                                    <input
                                        type="email"
                                        value={data.email || ""}
                                        disabled
                                        className="up-input"
                                    />
                                </div>
                            </div>

                            {/* Delivery addresses now live entirely in the Address collection,
                                managed from the saved-addresses page — not edited here. */}
                            <div className="up-divider"></div>
                            <p className="up-section-label">Delivery Addresses</p>

                            {loadingAddress ? (
                                <p style={{ fontSize: '0.85rem', color: 'var(--muted)', margin: '0 0 12px' }}>
                                    Loading your default address…
                                </p>
                            ) : defaultAddress ? (
                                <div className="up-default-address">
                                    <div className="up-default-address-top">
                                        <span className="up-default-address-label">{defaultAddress.label}</span>
                                        <span className="up-default-address-badge">Default</span>
                                    </div>
                                    <p className="up-default-address-text">
                                        {defaultAddress.address}
                                        {defaultAddress.city ? `, ${defaultAddress.city}` : ''}
                                        {defaultAddress.state ? `, ${defaultAddress.state}` : ''}
                                        {defaultAddress.pin ? ` – ${defaultAddress.pin}` : ''}
                                    </p>
                                </div>
                            ) : (
                                <p style={{ fontSize: '0.85rem', color: 'var(--muted)', margin: '0 0 12px' }}>
                                    You haven't set a default address yet.
                                </p>
                            )}

                            <div className="up-address-cta">
                                <div className="up-address-cta-text">
                                    <p>Manage your saved delivery addresses</p>
                                    <p>Add, edit, or set a default address for orders</p>
                                </div>
                                <Link to="/address" className="up-address-cta-link">
                                    Manage
                                </Link>
                            </div>

                            {/* Photo */}
                            <div className="up-divider"></div>
                            <p className="up-section-label">Profile Photo</p>

                            <div className="up-field">
                                <label
                                    className="up-file-label"
                                    style={show && errorMessage.pic ? { borderColor: 'var(--error)' } : {}}
                                >
                                    <span>📷</span>
                                    <span>{data.pic?.name || "Click to upload a photo"}</span>
                                    <input type="file" name="pic" onChange={getInputData} className="up-file-input" accept="image/*" />
                                </label>
                                {show && errorMessage.pic && <span className="up-input-error">{errorMessage.pic}</span>}
                            </div>

                            <button type="submit" className="up-btn" disabled={isSaving}>
                                <span className="up-btn-inner">
                                    {isSaving && <span className="up-spinner"></span>}
                                    {isSaving ? "Saving Changes..." : "Save Changes"}
                                </span>
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </>
    )
}