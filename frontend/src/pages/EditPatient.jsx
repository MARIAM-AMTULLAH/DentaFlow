
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

function EditPatient() {

    const { id } = useParams();
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        PatientCode: "",
        FullName: "",
        Gender: "",
        DateOfBirth: "",
        Phone: "",
        Email: "",
        Address: "",
        IsActive: true
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // LOAD EXISTING PATIENT DETAILS
    useEffect(() => {

        const fetchPatient = async () => {

            try {

                const response = await api.get(`/patients/${id}`);

                const patient =
                    response.data.patient || response.data;

                if (!patient || !patient.PatientID) {
                    setError("Patient record was not found.");
                    return;
                }

                setFormData({
                    PatientCode: patient.PatientCode || "",
                    FullName: patient.FullName || "",
                    Gender: patient.Gender || "",
                    DateOfBirth: patient.DateOfBirth
                        ? String(patient.DateOfBirth).slice(0, 10)
                        : "",
                    Phone: patient.Phone || "",
                    Email: patient.Email || "",
                    Address: patient.Address || "",
                    IsActive: Boolean(patient.IsActive)
                });

            } catch (err) {

                console.error("Error loading patient:", err);

                setError(
                    err.response?.data?.message ||
                    "Unable to load patient details."
                );

            } finally {

                setLoading(false);

            }
        };

        fetchPatient();

    }, [id]);


    // HANDLE INPUT CHANGES
    const handleChange = (e) => {

        const { name, value } = e.target;

        setFormData((previousData) => ({
            ...previousData,
            [name]: value
        }));

    };


    // VALIDATE AND UPDATE PATIENT
    const handleSubmit = async (e) => {

        e.preventDefault();

        setError("");
        setSuccess("");

        if (!formData.FullName.trim()) {
            setError("Patient full name is required.");
            return;
        }

        if (formData.FullName.trim().length > 100) {
            setError("Patient name cannot exceed 100 characters.");
            return;
        }

        const emailRegex =
            /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

        if (
            formData.Email.trim() &&
            !emailRegex.test(formData.Email.trim())
        ) {
            setError("Please enter a valid email address.");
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

            setSaving(true);

            const updatedData = {
                FullName: formData.FullName.trim(),
                Gender: formData.Gender || null,
                DateOfBirth: formData.DateOfBirth || null,
                Phone: formData.Phone.trim() || null,
                Email: formData.Email.trim() || null,
                Address: formData.Address.trim() || null,
                IsActive: formData.IsActive
            };

            const response = await api.put(
                `/patients/${id}`,
                updatedData
            );

            setSuccess(
                response.data.message ||
                "Patient updated successfully."
            );

            setTimeout(() => {
                navigate("/patients");
            }, 1500);

        } catch (err) {

            console.error("Patient update error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to update patient."
            );

        } finally {

            setSaving(false);

        }

    };


    if (loading) {
        return (
            <div className="text-center mt-5">
                <div className="spinner-border text-primary"></div>
                <p className="mt-2">Loading patient details...</p>
            </div>
        );
    }


    if (error && !formData.PatientCode) {
        return (
            <div className="alert alert-danger">
                {error}
                <div className="mt-3">
                    <button
                        className="btn btn-secondary"
                        onClick={() => navigate("/patients")}
                    >
                        Back to Patients
                    </button>
                </div>
            </div>
        );
    }


    return (

        <div className="registration-card">

            <div className="registration-heading">
                <div>
                    <h2>Edit Patient</h2>
                    <p>Update the patient's information below.</p>
                </div>
            </div>


            {error && (
                <div className="alert alert-danger">
                    {error}
                </div>
            )}

            {success && (
                <div className="alert alert-success">
                    {success}
                </div>
            )}


            <form onSubmit={handleSubmit} noValidate>

                <div className="mb-3">

                    <label className="form-label">
                        Patient Code
                    </label>

                    <input
                        type="text"
                        className="form-control"
                        value={formData.PatientCode}
                        readOnly
                    />

                    <small className="text-muted">
                        Patient Code cannot be changed.
                    </small>

                </div>


                <div className="mb-3">

                    <label className="form-label">
                        Full Name *
                    </label>

                    <input
                        type="text"
                        className="form-control"
                        name="FullName"
                        value={formData.FullName}
                        onChange={handleChange}
                        placeholder="Enter patient full name"
                    />

                </div>


                <div className="mb-3">

                    <label className="form-label">
                        Gender
                    </label>

                    <select
                        className="form-select"
                        name="Gender"
                        value={formData.Gender}
                        onChange={handleChange}
                    >
                        <option value="">Select Gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                    </select>

                </div>


                <div className="mb-3">

                    <label className="form-label">
                        Date of Birth
                    </label>

                    <input
                        type="date"
                        className="form-control"
                        name="DateOfBirth"
                        value={formData.DateOfBirth}
                        onChange={handleChange}
                    />

                </div>


                <div className="mb-3">

                    <label className="form-label">
                        Phone
                    </label>

                    <input
                        type="tel"
                        className="form-control"
                        name="Phone"
                        value={formData.Phone}
                        onChange={handleChange}
                        placeholder="Enter phone number"
                    />

                </div>


                <div className="mb-3">

                    <label className="form-label">
                        Email
                    </label>

                    <input
                        type="email"
                        className="form-control"
                        name="Email"
                        value={formData.Email}
                        onChange={handleChange}
                        placeholder="Enter email address"
                    />

                </div>


                <div className="mb-3">

                    <label className="form-label">
                        Address
                    </label>

                    <textarea
                        className="form-control"
                        name="Address"
                        value={formData.Address}
                        onChange={handleChange}
                        rows="3"
                        placeholder="Enter patient address"
                    />

                </div>


                <div className="mb-4">

                    <label className="form-label">
                        Patient Status
                    </label>

                    <select
                        className="form-select"
                        name="IsActive"
                        value={String(formData.IsActive)}
                        onChange={(e) =>
                            setFormData((previousData) => ({
                                ...previousData,
                                IsActive: e.target.value === "true"
                            }))
                        }
                    >
                        <option value="true">Active</option>
                        <option value="false">Inactive</option>
                    </select>

                </div>


                <div className="registration-actions">

                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => navigate("/patients")}
                        disabled={saving}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={saving}
                    >
                        {saving ? "Updating..." : "Update Patient"}
                    </button>

                </div>

            </form>

        </div>

    );

}

export default EditPatient;
