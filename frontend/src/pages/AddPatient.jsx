
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";


function AddPatient() {

    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        FullName: "",
        Gender: "",
        DateOfBirth: "",
        Phone: "",
        Email: "",
        Address: ""
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Update form fields
    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previousData) => ({
            ...previousData,
            [name]: value
        }));
    };

    // Submit patient registration
    const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!formData.FullName.trim()) {
        setError("Patient full name is required.");
        return;
    }
        const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

        if (
            formData.Email.trim() &&
            !emailRegex.test(formData.Email.trim())
        ) {
            setError("Please enter a valid email address, such as patient@gmail.com.");
            return;
        }

        if (
            formData.DateOfBirth &&
            formData.DateOfBirth > new Date().toISOString().slice(0, 10)
        ) {
            setError("Date of birth cannot be in the future.");
            return;
        }

        try {
            setLoading(true);

            const response = await api.post("/patients", {
                ...formData,
                FullName: formData.FullName.trim(),
                Gender: formData.Gender || null,
                DateOfBirth: formData.DateOfBirth || null,
                Phone: formData.Phone.trim() || null,
                Email: formData.Email.trim() || null,
                Address: formData.Address.trim() || null
            });

            if (response.data.success) {
                setSuccess(
                    `Patient registered successfully! Patient Code: ${response.data.patient.PatientCode}`
                );

                setFormData({
                    FullName: "",
                    Gender: "",
                    DateOfBirth: "",
                    Phone: "",
                    Email: "",
                    Address: ""
                });

                // Return to patient list after successful registration
                setTimeout(() => {
                    navigate("/patients");
                }, 1800);
            }

        } catch (err) {
            console.error("Registration error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to register patient. Please try again."
            );

        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="add-patient-page">

            {/* Page Heading */}

            <div className="page-heading">

                <h2>Register New Patient</h2>

                <p>
                    Enter the patient's information to create a new record.
                </p>

            </div>


            <div className="content-card registration-card">

                <div className="registration-heading">

                    <div className="registration-icon">
                        <i className="bi bi-person-plus"></i>
                    </div>

                    <div>
                        <h5>Patient Information</h5>
                        <p>Fields marked with * are required.</p>
                    </div>

                </div>


                {/* Error Message */}

                {error && (
                    <div className="alert alert-danger">
                        <i className="bi bi-exclamation-circle me-2"></i>
                        {error}
                    </div>
                )}


                {/* Success Message */}

                {success && (
                    <div className="alert alert-success">
                        <i className="bi bi-check-circle me-2"></i>
                        {success}
                    </div>
                )}


                <form onSubmit={handleSubmit} noValidate>

                    <div className="row g-4">

                        {/* Full Name */}

                        <div className="col-md-6">

                            <label className="form-label">
                                Full Name *
                            </label>

                            <input
                                type="text"
                                className="form-control"
                                name="FullName"
                                placeholder="Enter patient's full name"
                                value={formData.FullName}
                                onChange={handleChange}
                                maxLength="100"
                                required
                            />

                        </div>


                        {/* Gender */}

                        <div className="col-md-6">

                            <label className="form-label">
                                Gender
                            </label>

                            <select
                                className="form-select"
                                name="Gender"
                                value={formData.Gender}
                                onChange={handleChange}
                            >
                                <option value="">Select gender</option>
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                                <option value="Other">Other</option>
                            </select>

                        </div>


                        {/* Date of Birth */}

                        <div className="col-md-6">

                            <label className="form-label">
                                Date of Birth
                            </label>

                            <input
                                type="date"
                                className="form-control"
                                name="DateOfBirth"
                                value={formData.DateOfBirth}
                                onChange={handleChange}
                                max={new Date().toISOString().slice(0, 10)}
                            />

                        </div>


                        {/* Phone */}

                        <div className="col-md-6">

                            <label className="form-label">
                                Phone Number
                            </label>

                            <input
                                type="tel"
                                className="form-control"
                                name="Phone"
                                placeholder="e.g. 03001234567"
                                value={formData.Phone}
                                onChange={handleChange}
                                maxLength="20"
                            />

                        </div>


                        {/* Email */}

                        <div className="col-md-6">

                            <label className="form-label">
                                Email Address
                            </label>

                            <input
                                type="email"
                                className="form-control"
                                name="Email"
                                placeholder="example@email.com"
                                value={formData.Email}
                                onChange={handleChange}
                                maxLength="150"
                            />

                        </div>


                        {/* Address */}

                        <div className="col-md-6">

                            <label className="form-label">
                                Address
                            </label>

                            <input
                                type="text"
                                className="form-control"
                                name="Address"
                                placeholder="Enter patient's address"
                                value={formData.Address}
                                onChange={handleChange}
                                maxLength="300"
                            />

                        </div>

                    </div>


                    {/* Automatic Patient Code Information */}

                    <div className="auto-code-info">

                        <i className="bi bi-info-circle"></i>

                        <span>
                            Patient Code will be generated automatically
                            after registration.
                        </span>

                    </div>  


                    {/* Form Buttons */}

                    <div className="registration-actions">

                        <button
                            type="button"
                            className="btn btn-outline-secondary"
                            onClick={() => navigate("/patients")}
                            disabled={loading}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="btn btn-success"
                            disabled={loading}
                        >

                            {loading ? (
                                <>
                                    <span className="spinner-border spinner-border-sm me-2"></span>
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <i className="bi bi-check-lg me-2"></i>
                                    Save Patient
                                </>
                            )}

                        </button>

                    </div>

                </form>

            </div>

        </div>
    );
}

export default AddPatient;
