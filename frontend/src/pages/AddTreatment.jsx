
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

function AddTreatment() {
    const navigate = useNavigate();

    const [options, setOptions] = useState({
        patients: [],
        treatmentTypes: [],
        staff: []
    });

    const [formData, setFormData] = useState({
        PatientID: "",
        TreatmentTypeID: "",
        DentistID: "",
        Description: "",
        AgreedAmount: "",
        StartDate: "",
        EndDate: "",
        TreatmentStatus: "Ongoing"
    });

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const loadOptions = async () => {
            try {
                setLoading(true);
                const response = await api.get("/treatments/options");
                setOptions(response.data);
            } catch (err) {
                setError("Unable to load patients and treatment options.");
            } finally {
                setLoading(false);
            }
        };

        loadOptions();
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!formData.PatientID) {
            setError("Please select a patient.");
            return;
        }

        if (!formData.TreatmentTypeID) {
            setError("Please select a treatment type.");
            return;
        }

        if (!formData.AgreedAmount ||
            !Number.isFinite(Number(formData.AgreedAmount)) ||
            Number(formData.AgreedAmount) <= 0) {
            setError("Enter a valid treatment amount greater than zero.");
            return;
        }

        if (!formData.StartDate) {
            setError("Please select a start date.");
            return;
        }

        if (formData.EndDate &&
            formData.EndDate < formData.StartDate) {
            setError("End date cannot be before start date.");
            return;
        }

        const today = new Date().toISOString().split("T")[0];

        if (formData.StartDate > today || formData.EndDate > today) {
            setError("Treatment dates cannot be in the future.");
            return;
        }

        try {
            setSaving(true);

            const payload = {
                ...formData,
                DentistID: formData.DentistID || null,
                EndDate: formData.EndDate || null
            };

            await api.post("/treatments", payload);

            alert("Treatment added successfully!");
            navigate("/treatments");

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save treatment."
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="text-center p-5">Loading form data...</div>;
    }

    return (
        <div className="treatment-form-page">
            <div className="page-heading">
                <div>
                    <h2>Add New Treatment</h2>
                    <p>Register a treatment for an existing patient.</p>
                </div>
            </div>

            <div className="treatment-form-card">
                {error && (
                    <div className="alert alert-danger">{error}</div>
                )}

                <form onSubmit={handleSubmit}>
                    <h5 className="form-section-title">Patient Information</h5>

                    <div className="row g-3">
                        <div className="col-md-6">
                            <label className="form-label">Select Patient *</label>
                            <select
                                className="form-select"
                                name="PatientID"
                                value={formData.PatientID}
                                onChange={handleChange}
                                required
                            >
                                <option value="">Choose patient</option>
                                {options.patients.map((patient) => (
                                    <option
                                        key={patient.PatientID}
                                        value={patient.PatientID}
                                    >
                                        {patient.PatientCode} - {patient.FullName}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="col-md-6">
                            <label className="form-label">Dentist / Staff</label>
                            <select
                                className="form-select"
                                name="DentistID"
                                value={formData.DentistID}
                                onChange={handleChange}
                            >
                                <option value="">Not assigned</option>
                                {options.staff.map((person) => (
                                    <option
                                        key={person.StaffID}
                                        value={person.StaffID}
                                    >
                                        {person.FullName} - {person.JobTitle}
                                    </option>
                                ))}
                            </select>
                            <small className="text-muted">
                                Select the dentist responsible for this treatment.
                            </small>
                        </div>
                    </div>

                    <hr className="my-4" />

                    <h5 className="form-section-title">Treatment Information</h5>

                    <div className="row g-3">
                        <div className="col-md-6">
                            <label className="form-label">Treatment Type *</label>
                            <select
                                className="form-select"
                                name="TreatmentTypeID"
                                value={formData.TreatmentTypeID}
                                onChange={handleChange}
                                required
                            >
                                <option value="">Choose treatment type</option>
                                {options.treatmentTypes.map((item) => (
                                    <option
                                        key={item.TreatmentTypeID}
                                        value={item.TreatmentTypeID}
                                    >
                                        {item.TypeName}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="col-md-6">
                            <label className="form-label">Agreed Amount (PKR) *</label>
                            <input
                                type="number"
                                className="form-control"
                                name="AgreedAmount"
                                value={formData.AgreedAmount}
                                onChange={handleChange}
                                min="0.01"
                                max="9999999999.99"
                                step="0.01"
                                required
                            />
                        </div>

                        <div className="col-12">
                            <label className="form-label">Description</label>
                            <textarea
                                className="form-control"
                                name="Description"
                                rows="3"
                                maxLength="500"
                                placeholder="Enter treatment details..."
                                value={formData.Description}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="col-md-4">
                            <label className="form-label">Start Date *</label>
                            <input
                                type="date"
                                className="form-control"
                                name="StartDate"
                                value={formData.StartDate}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="col-md-4">
                            <label className="form-label">End Date</label>
                            <input
                                type="date"
                                className="form-control"
                                name="EndDate"
                                value={formData.EndDate}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="col-md-4">
                            <label className="form-label">Treatment Status</label>
                            <select
                                className="form-select"
                                name="TreatmentStatus"
                                value={formData.TreatmentStatus}
                                onChange={handleChange}
                            >
                                <option value="Pending">Pending</option>
                                <option value="Ongoing">Ongoing</option>
                                <option value="Completed">Completed</option>
                                <option value="Cancelled">Cancelled</option>
                            </select>
                        </div>
                    </div>

                    <div className="d-flex justify-content-end gap-2 mt-4">
                        <button
                            type="button"
                            className="btn btn-outline-secondary"
                            onClick={() => navigate("/treatments")}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={saving}
                        >
                            {saving ? "Saving..." : "Save Treatment"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default AddTreatment;
