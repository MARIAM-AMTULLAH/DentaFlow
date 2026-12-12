
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

function InstallmentForm() {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEdit = Boolean(id);

    const [treatments, setTreatments] = useState([]);
    const [formData, setFormData] = useState({
        TreatmentID: "",
        DueDate: "",
        DueAmount: "",
        Notes: ""
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const loadData = async () => {
            try {
                const optionsResponse = await api.get("/installments/options");
                setTreatments(optionsResponse.data);

                if (isEdit) {
                    const response = await api.get(`/installments/${id}`);
                    const item = response.data;

                    const dateOnly = (value) =>
                        value ? new Date(value).toISOString().split("T")[0] : "";

                    setFormData({
                        TreatmentID: String(item.TreatmentID),
                        DueDate: dateOnly(item.DueDate),
                        DueAmount: item.DueAmount,
                        Notes: item.Notes || ""
                    });
                }
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load installment information."
                );
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [id, isEdit]);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const selectedTreatment = treatments.find(
        (item) => String(item.TreatmentID) === String(formData.TreatmentID)
    );

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!formData.TreatmentID) {
            setError("Please select a treatment.");
            return;
        }

        if (!formData.DueDate) {
            setError("Please select a due date.");
            return;
        }

        if (!Number.isFinite(Number(formData.DueAmount)) ||
            Number(formData.DueAmount) <= 0) {
            setError("Enter a valid installment amount greater than zero.");
            return;
        }

        try {
            setSaving(true);

            if (isEdit) {
                await api.put(`/installments/${id}`, formData);
                alert("Installment updated successfully.");
            } else {
                await api.post("/installments", formData);
                alert("Installment added successfully.");
            }

            navigate("/installments");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save installment."
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="text-center p-5">Loading form...</div>;
    }

    return (
        <div className="installment-form-page">
            <div className="page-heading">
                <div>
                    <h2>{isEdit ? "Edit Installment" : "Add Installment"}</h2>
                    <p>
                        {isEdit
                            ? `Update installment INS-${id}.`
                            : "Create a scheduled installment for a treatment."}
                    </p>
                </div>
            </div>

            <div className="installment-form-card">
                {error && (
                    <div className="alert alert-danger">{error}</div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                        <label className="form-label">Select Treatment *</label>

                        <select
                            className="form-select"
                            name="TreatmentID"
                            value={formData.TreatmentID}
                            onChange={handleChange}
                            required
                            disabled={isEdit}
                        >
                            <option value="">Choose treatment</option>

                            {treatments.map((item) => (
                                <option
                                    key={item.TreatmentID}
                                    value={item.TreatmentID}
                                >
                                    {item.PatientCode} - {item.PatientName}
                                    {" | "}{item.TypeName}
                                    {" | PKR "}
                                    {Number(item.AgreedAmount).toLocaleString()}
                                </option>
                            ))}
                        </select>

                        {isEdit && (
                            <small className="text-muted">
                                The treatment cannot be changed while editing a schedule.
                            </small>
                        )}
                    </div>

                    {selectedTreatment && (
                        <div className="selected-treatment-info mb-3">
                            <strong>{selectedTreatment.PatientName}</strong>
                            <p className="mb-1">
                                Treatment: {selectedTreatment.TypeName}
                            </p>
                            <p className="mb-0">
                                Agreed Amount: PKR{" "}
                                {Number(selectedTreatment.AgreedAmount).toLocaleString()}
                            </p>
                        </div>
                    )}

                    <div className="row g-3">
                        <div className="col-md-6">
                            <label className="form-label">Due Date *</label>
                            <input
                                type="date"
                                className="form-control"
                                name="DueDate"
                                value={formData.DueDate}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="col-md-6">
                            <label className="form-label">
                                Installment Amount (PKR) *
                            </label>
                            <input
                                type="number"
                                className="form-control"
                                name="DueAmount"
                                value={formData.DueAmount}
                                onChange={handleChange}
                                min="0.01"
                                max="9999999999.99"
                                step="0.01"
                                required
                            />
                        </div>

                        <div className="col-12">
                            <label className="form-label">Notes</label>
                            <textarea
                                className="form-control"
                                name="Notes"
                                rows="3"
                                maxLength="500"
                                placeholder="Optional installment details..."
                                value={formData.Notes}
                                onChange={handleChange}
                            />
                        </div>
                    </div>

                    <div className="d-flex justify-content-end gap-2 mt-4">
                        <button
                            type="button"
                            className="btn btn-outline-secondary"
                            onClick={() => navigate("/installments")}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={saving}
                        >
                            {saving
                                ? "Saving..."
                                : isEdit
                                    ? "Update Installment"
                                    : "Save Installment"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default InstallmentForm;
