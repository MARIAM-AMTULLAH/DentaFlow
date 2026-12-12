import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import { getUser } from "../utils/auth";

export default function AddExpense() {
    const navigate = useNavigate();

    const [form, setForm] = useState({
        RecordedByUserID: String(getUser()?.id ?? ""),
        ExpenseTitle: "",
        Category: "",
        Amount: "",
        ExpenseDate: new Date().toISOString().slice(0, 10),
        Description: ""
    });

    const [error, setError] = useState("");

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            await api.post("/expenses", {
                ...form,
                RecordedByUserID: Number(form.RecordedByUserID),
                Amount: Number(form.Amount)
            });

            alert("Expense recorded successfully!");
            navigate("/expenses");
        } catch (err) {
            setError(err.response?.data?.message || "Unable to save expense.");
        }
    };

    return (
        <div className="container-fluid p-4">
            <h2 className="mb-4">Record New Expense</h2>

            {error && <div className="alert alert-danger">{error}</div>}

            <div className="card p-4 shadow-sm">
                <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                        <label className="form-label">Expense Title *</label>
                        <input className="form-control" name="ExpenseTitle"
                            value={form.ExpenseTitle} onChange={handleChange} required />
                    </div>

                    <div className="mb-3">
                        <label className="form-label">Category *</label>
                        <select className="form-select" name="Category"
                            value={form.Category} onChange={handleChange} required>
                            <option value="">Select Category</option>
                            <option>Utilities</option>
                            <option>Rent</option>
                            <option>Equipment</option>
                            <option>Medical Supplies</option>
                            <option>Salaries</option>
                            <option>Maintenance</option>
                            <option>Other</option>
                        </select>
                    </div>

                    <div className="mb-3">
                        <label className="form-label">Amount (PKR) *</label>
                        <input type="number" min="0.01" step="0.01"
                            className="form-control" name="Amount"
                            value={form.Amount} onChange={handleChange} required />
                    </div>

                    <div className="mb-3">
                        <label className="form-label">Expense Date</label>
                        <input type="date" className="form-control" name="ExpenseDate"
                            value={form.ExpenseDate} onChange={handleChange} />
                    </div>

                    <div className="mb-3">
                        <label className="form-label">Description</label>
                        <textarea className="form-control" name="Description"
                            value={form.Description} onChange={handleChange} />
                    </div>

                    <button className="btn btn-primary me-2" type="submit">
                        Save Expense
                    </button>
                    <button className="btn btn-secondary" type="button"
                        onClick={() => navigate("/expenses")}>
                        Cancel
                    </button>
                </form>
            </div>
        </div>
    );
}