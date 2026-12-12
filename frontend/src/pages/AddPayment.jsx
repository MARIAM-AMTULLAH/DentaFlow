
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { getUser } from "../utils/auth";

function AddPayment() {
    const navigate = useNavigate();

    const [options, setOptions] = useState({
        treatments: [],
        schedules: [],
        users: []
    });

    const [form, setForm] = useState({
        TreatmentID: "",
        ScheduleID: "",
        RecordedByUserID: "",
        Amount: "",
        PaymentDate: new Date().toLocaleDateString("en-CA"),
        PaymentMethod: "Cash"
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        const loadOptions = async () => {
            try {
                const response = await api.get("/payments/options");
                setOptions(response.data);

                if (response.data.users.length === 1) {
                    setForm(prev => ({
                        ...prev,
                        RecordedByUserID: String(
                            response.data.users.find(u => u.UserID === getUser()?.id)?.UserID
                            ?? response.data.users[0].UserID
                        )
                    }));
                }
            } catch (err) {
                setError(err.response?.data?.message || "Unable to load form data.");
            } finally {
                setLoading(false);
            }
        };

        loadOptions();
    }, []);

    const selectedTreatment = options.treatments.find(
        t => String(t.TreatmentID) === form.TreatmentID
    );

    const treatmentSchedules = useMemo(() => {
        return options.schedules.filter(
            s => String(s.TreatmentID) === form.TreatmentID
        );
    }, [options.schedules, form.TreatmentID]);

    const selectedSchedule = treatmentSchedules.find(
        s => String(s.ScheduleID) === form.ScheduleID
    );

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm(prev => ({
            ...prev,
            [name]: value,
            ...(name === "TreatmentID" ? { ScheduleID: "" } : {})
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");

        if (!form.TreatmentID || !form.RecordedByUserID ||
            !form.Amount || !form.PaymentMethod || !form.PaymentDate) {
            setError("Please complete all required fields.");
            return;
        }

        if (Number(form.Amount) <= 0 || !Number.isFinite(Number(form.Amount))) {
            setError("Enter a valid payment amount greater than zero.");
            return;
        }

        try {
            setSaving(true);

            const response = await api.post("/payments", {
                ...form,
                TreatmentID: Number(form.TreatmentID),
                ScheduleID: form.ScheduleID ? Number(form.ScheduleID) : null,
                RecordedByUserID: Number(form.RecordedByUserID),
                Amount: Number(form.Amount)
            });

            setSuccess(
                `Payment recorded successfully. Payment ID: ${response.data.PaymentID}`
            );

            setTimeout(() => {
                navigate(`/payments/receipt/${response.data.PaymentID}`);
            }, 1200);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to record payment.");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="container py-5 text-center">Loading payment form...</div>;
    }

    return (
        <div className="container-fluid py-3">
            <div className="mb-4">
                <Link to="/payments" className="text-decoration-none">
                    <i className="bi bi-arrow-left me-2"></i>
                    Back to Payments
                </Link>
                <h2 className="fw-bold mt-3">Record New Payment</h2>
                <p className="text-muted">
                    Record a payment against a patient's treatment.
                </p>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}
            {success && <div className="alert alert-success">{success}</div>}

            {options.users.length === 0 && (
                <div className="alert alert-warning">
                    No active system users are available. Activate an existing user
                    or create an active user before recording payments.
                </div>
            )}

            <div className="card border-0 shadow-sm">
                <div className="card-body p-4">
                    <form onSubmit={handleSubmit}>
                        <div className="row g-3">
                            <div className="col-md-6">
                                <label className="form-label">Treatment *</label>
                                <select
                                    className="form-select"
                                    name="TreatmentID"
                                    value={form.TreatmentID}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="">Select Treatment</option>
                                    {options.treatments.map(t => (
                                        <option key={t.TreatmentID} value={t.TreatmentID}>
                                            {t.PatientName} ({t.PatientCode}) -
                                            Treatment #{t.TreatmentID}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="col-md-6">
                                <label className="form-label">Installment (Optional)</label>
                                <select
                                    className="form-select"
                                    name="ScheduleID"
                                    value={form.ScheduleID}
                                    onChange={handleChange}
                                    disabled={!form.TreatmentID}
                                >
                                    <option value="">No specific installment</option>
                                    {treatmentSchedules.map(s => (
                                        <option key={s.ScheduleID} value={s.ScheduleID}>
                                            Schedule #{s.ScheduleID} -
                                            Rs. {Number(s.DueAmount).toLocaleString("en-PK")}
                                            - {new Date(s.DueDate).toLocaleDateString()}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {selectedTreatment && (
                                <div className="col-12">
                                    <div className="alert alert-info mb-0">
                                        <strong>Patient:</strong> {selectedTreatment.PatientName}
                                        <br />
                                        <strong>Agreed Treatment Amount:</strong>{" "}
                                        Rs. {Number(selectedTreatment.AgreedAmount).toLocaleString("en-PK")}
                                        {selectedSchedule && (
                                            <>
                                                <br />
                                                <strong>Selected Installment Amount:</strong>{" "}
                                                Rs. {Number(selectedSchedule.DueAmount).toLocaleString("en-PK")}
                                            </>
                                        )}
                                    </div>
                                </div>
                            )}

                            <div className="col-md-6">
                                <label className="form-label">Payment Amount (Rs.) *</label>
                                <input
                                    type="number"
                                    className="form-control"
                                    name="Amount"
                                    value={form.Amount}
                                    onChange={handleChange}
                                    min="0.01"
                                    step="0.01"
                                    required
                                />
                            </div>

                            <div className="col-md-6">
                                <label className="form-label">Payment Date *</label>
                                <input
                                    type="date"
                                    className="form-control"
                                    name="PaymentDate"
                                    value={form.PaymentDate}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="col-md-6">
                                <label className="form-label">Payment Method *</label>
                                <select
                                    className="form-select"
                                    name="PaymentMethod"
                                    value={form.PaymentMethod}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="Cash">Cash</option>
                                    <option value="Card">Card</option>
                                    <option value="Bank Transfer">Bank Transfer</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>

                            <div className="col-md-6">
                                <label className="form-label">Recorded By *</label>
                                <select
                                    className="form-select"
                                    name="RecordedByUserID"
                                    value={form.RecordedByUserID}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="">Select User</option>
                                    {options.users.map(user => (
                                        <option key={user.UserID} value={user.UserID}>
                                            {user.FullName}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="d-flex gap-2 mt-4">
                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={saving || options.users.length === 0}
                            >
                                {saving ? "Saving..." : "Record Payment"}
                            </button>

                            <Link to="/payments" className="btn btn-outline-secondary">
                                Cancel
                            </Link>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default AddPayment;
