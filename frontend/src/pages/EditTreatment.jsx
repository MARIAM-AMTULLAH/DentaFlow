
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

function EditTreatment() {
    const { id } = useParams();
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

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const loadData = async () => {
            try {
                const [optionsResponse, treatmentResponse] = await Promise.all([
                    api.get("/treatments/options"),
                    api.get(`/treatments/${id}`)
                ]);

                setOptions(optionsResponse.data);

                const treatment = treatmentResponse.data;

                const dateOnly = (value) =>
                    value ? new Date(value).toISOString().split("T")[0] : "";

                setFormData({
                    PatientID: String(treatment.PatientID),
                    TreatmentTypeID: String(treatment.TreatmentTypeID),
                    DentistID: treatment.DentistID
                        ? String(treatment.DentistID) : "",
                    Description: treatment.Description || "",
                    AgreedAmount: treatment.AgreedAmount,
                    StartDate: dateOnly(treatment.StartDate),
                    EndDate: dateOnly(treatment.EndDate),
                    TreatmentStatus: treatment.TreatmentStatus
                });

            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load treatment information."
                );
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [id]);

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

        if (!formData.PatientID || !formData.TreatmentTypeID) {
            setError("Please select a patient and treatment type.");
            return;
        }

        if (!formData.AgreedAmount ||
            !Number.isFinite(Number(formData.AgreedAmount)) ||
            Number(formData.AgreedAmount) <= 0) {
            setError("Enter a valid agreed amount greater than zero.");
            return;
        }

        if (!formData.StartDate) {
            setError("Start date is required.");
            return;
        }

        if (formData.EndDate &&
            formData.EndDate < formData.StartDate) {
            setError("End date cannot be before start date.");
            return;
        }

        try {
            setSaving(true);

            await api.put(`/treatments/${id}`, {
                ...formData,
                DentistID: formData.DentistID || null,
                EndDate: formData.EndDate || null
            });

            alert("Treatment updated successfully!");
            navigate(`/treatments/view/${id}`);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update treatment."
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="text-center p-5">Loading treatment...</div>;
    }

    return (
        <div className="treatment-form-page">
            <div className="page-heading">
                <div>
                    <h2>Edit Treatment</h2>
                    <p>Update treatment record TR-{id}.</p>
                </div>
            </div>

            <div className="treatment-form-card">
                {error && (
                    <div className="alert alert-danger">{error}</div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="row g-3">
                        <div className="col-md-6">
                            <label className="form-label">Patient *</label>
                            <select
                                className="form-select"
                                name="PatientID"
                                value={formData.PatientID}
                                onChange={handleChange}
                                required
                            >
                                <option value="">Choose patient</option>
                                {options.patients.map((p) => (
                                    <option key={p.PatientID} value={p.PatientID}>
                                        {p.PatientCode} - {p.FullName}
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
                                {options.staff.map((s) => (
                                    <option key={s.StaffID} value={s.StaffID}>
                                        {s.FullName} - {s.JobTitle}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="col-md-6">
                            <label className="form-label">Treatment Type *</label>
                            <select
                                className="form-select"
                                name="TreatmentTypeID"
                                value={formData.TreatmentTypeID}
                                onChange={handleChange}
                                required
                            >
                                <option value="">Choose type</option>
                                {options.treatmentTypes.map((t) => (
                                    <option
                                        key={t.TreatmentTypeID}
                                        value={t.TreatmentTypeID}
                                    >
                                        {t.TypeName}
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
                            <label className="form-label">Status</label>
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
                            onClick={() => navigate(`/treatments/view/${id}`)}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={saving}
                        >
                            {saving ? "Updating..." : "Update Treatment"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default EditTreatment;
