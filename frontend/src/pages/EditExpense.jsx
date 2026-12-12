import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

const categories = [
    "Utilities", "Rent", "Equipment", "Medical Supplies",
    "Salaries", "Maintenance", "Other"
];

export default function EditExpense() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [form, setForm] = useState({
        ExpenseTitle: "",
        Category: "",
        Amount: "",
        ExpenseDate: "",
        Description: ""
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        api.get(`/expenses/${id}`)
            .then(res => {
                const e = res.data;
                setForm({
                    ExpenseTitle: e.ExpenseTitle || "",
                    Category: e.Category || "",
                    Amount: e.Amount ?? "",
                    ExpenseDate: e.ExpenseDate ? e.ExpenseDate.slice(0, 10) : "",
                    Description: e.Description || ""
                });
            })
            .catch(err => setError(err.response?.data?.message || "Unable to load expense."))
            .finally(() => setLoading(false));
    }, [id]);

    const handleChange = (e) =>
        setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        try {
            setSaving(true);
            await api.put(`/expenses/${id}`, { ...form, Amount: Number(form.Amount) });
            alert("Expense updated successfully!");
            navigate(`/expenses/view/${id}`);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to update expense.");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="container py-5 text-center">Loading expense...</div>;
    }

    // keep a legacy category selectable even if it is not in the default list
    const options = form.Category && !categories.includes(form.Category)
        ? [form.Category, ...categories]
        : categories;

    return (
        <div className="container-fluid p-4">
            <h2 className="mb-4">Edit Expense</h2>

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
                            {options.map(c => <option key={c}>{c}</option>)}
                        </select>
                    </div>

                    <div className="mb-3">
                        <label className="form-label">Amount (PKR) *</label>
                        <input type="number" min="0.01" step="0.01" className="form-control"
                            name="Amount" value={form.Amount} onChange={handleChange} required />
                    </div>

                    <div className="mb-3">
                        <label className="form-label">Expense Date</label>
                        <input type="date" className="form-control" name="ExpenseDate"
                            value={form.ExpenseDate} onChange={handleChange} />
                    </div>

                    <div className="mb-3">
                        <label className="form-label">Description</label>
                        <textarea className="form-control" name="Description" rows="3"
                            value={form.Description} onChange={handleChange} />
                    </div>

                    <button className="btn btn-primary me-2" type="submit" disabled={saving}>
                        {saving ? "Saving..." : "Update Expense"}
                    </button>
                    <button className="btn btn-secondary" type="button"
                        onClick={() => navigate(`/expenses/view/${id}`)}>
                        Cancel
                    </button>
                </form>
            </div>
        </div>
    );
}
