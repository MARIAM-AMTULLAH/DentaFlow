import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { downloadCSV, formatMoney } from "../utils/auth";

const tabs = [
    { key: "collections", label: "Collections" },
    { key: "outstanding", label: "Outstanding Balances" },
    { key: "category", label: "Treatment-wise" }
];

export default function Reports() {
    const [tab, setTab] = useState("collections");
    const [filters, setFilters] = useState({ from: "", to: "", group: "day" });
    const [summary, setSummary] = useState(null);
    const [collections, setCollections] = useState([]);
    const [outstanding, setOutstanding] = useState([]);
    const [category, setCategory] = useState([]);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const loadReports = async () => {
        setLoading(true);
        setError("");

        const params = {};
        if (filters.from) params.from = filters.from;
        if (filters.to) params.to = filters.to;

        try {
            const [sum, col, out, cat] = await Promise.all([
                api.get("/reports/summary", { params }),
                api.get("/reports/collections", { params: { ...params, group: filters.group } }),
                api.get("/reports/outstanding"),
                api.get("/reports/by-category")
            ]);

            setSummary(sum.data);
            setCollections(col.data);
            setOutstanding(out.data);
            setCategory(cat.data);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load reports.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadReports();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleChange = (e) =>
        setFilters({ ...filters, [e.target.name]: e.target.value });

    const exportCurrent = () => {
        if (tab === "collections") {
            downloadCSV("collection-report.csv", collections.map(r => ({
                Period: r.Period,
                Payments: r.PaymentCount,
                Collected: r.TotalCollected,
                RunningTotal: r.RunningTotal
            })));
        } else if (tab === "outstanding") {
            downloadCSV("outstanding-balances.csv", outstanding.map(r => ({
                PatientCode: r.PatientCode,
                Patient: r.PatientName,
                Phone: r.Phone,
                Treatment: r.TypeName,
                Agreed: r.AgreedAmount,
                Paid: r.TotalPaid,
                Remaining: r.RemainingBalance
            })));
        } else {
            downloadCSV("treatment-wise-report.csv", category.map(r => ({
                Rank: r.CollectionRank,
                Treatment: r.TypeName,
                Treatments: r.TreatmentCount,
                Agreed: r.TotalAgreed,
                Collected: r.TotalPaid,
                Outstanding: r.Outstanding
            })));
        }
    };

    const maxCollected = Math.max(1, ...collections.map(r => Number(r.TotalCollected)));

    const cards = summary ? [
        { label: "Total Collections", value: formatMoney(summary.TotalCollections), icon: "bi-cash-stack", cls: "text-success" },
        { label: "Payments Received", value: summary.PaymentCount, icon: "bi-receipt", cls: "" },
        { label: "Total Expenses", value: formatMoney(summary.TotalExpenses), icon: "bi-wallet2", cls: "text-danger" },
        { label: "Net Income", value: formatMoney(summary.NetIncome), icon: "bi-graph-up-arrow", cls: summary.NetIncome >= 0 ? "text-success" : "text-danger" },
        { label: "Outstanding Balance", value: formatMoney(summary.OutstandingBalance), icon: "bi-hourglass-split", cls: "text-warning" }
    ] : [];

    return (
        <div className="container-fluid p-4">
            <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2 no-print">
                <div>
                    <h2>Financial Reports</h2>
                    <p className="text-muted mb-0">
                        Collections are calculated from valid (non-reversed) payments only.
                    </p>
                </div>

                <div className="d-flex gap-2">
                    <button className="btn btn-outline-secondary" onClick={exportCurrent}>
                        <i className="bi bi-filetype-csv me-2"></i>Export CSV
                    </button>
                    <button className="btn btn-outline-primary" onClick={() => window.print()}>
                        <i className="bi bi-printer me-2"></i>Print / PDF
                    </button>
                </div>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}

            <div className="card p-3 mb-4 shadow-sm no-print">
                <div className="row g-3 align-items-end">
                    <div className="col-md-3">
                        <label className="form-label">From</label>
                        <input type="date" className="form-control" name="from"
                            value={filters.from} onChange={handleChange} />
                    </div>
                    <div className="col-md-3">
                        <label className="form-label">To</label>
                        <input type="date" className="form-control" name="to"
                            value={filters.to} onChange={handleChange} />
                    </div>
                    <div className="col-md-3">
                        <label className="form-label">Group Collections By</label>
                        <select className="form-select" name="group"
                            value={filters.group} onChange={handleChange}>
                            <option value="day">Day</option>
                            <option value="month">Month</option>
                        </select>
                    </div>
                    <div className="col-md-3">
                        <button className="btn btn-primary w-100" onClick={loadReports} disabled={loading}>
                            {loading ? "Loading..." : "Generate Report"}
                        </button>
                    </div>
                </div>
            </div>

            <div className="row g-3 mb-4">
                {cards.map(c => (
                    <div className="col-6 col-xl" key={c.label}>
                        <div className="card shadow-sm p-3 h-100">
                            <small className="text-muted">
                                <i className={`bi ${c.icon} me-1`}></i>{c.label}
                            </small>
                            <h5 className={`mb-0 mt-1 ${c.cls}`}>{c.value}</h5>
                        </div>
                    </div>
                ))}
            </div>

            <ul className="nav nav-tabs mb-3 no-print">
                {tabs.map(t => (
                    <li className="nav-item" key={t.key}>
                        <button className={`nav-link ${tab === t.key ? "active" : ""}`}
                            onClick={() => setTab(t.key)}>
                            {t.label}
                        </button>
                    </li>
                ))}
            </ul>

            <div className="card shadow-sm">
                <div className="table-responsive">
                    {tab === "collections" && (
                        <table className="table table-hover align-middle mb-0">
                            <thead className="table-light">
                                <tr>
                                    <th>{filters.group === "month" ? "Month" : "Date"}</th>
                                    <th>Payments</th>
                                    <th>Collected</th>
                                    <th style={{ width: "30%" }}></th>
                                    <th>Running Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {collections.map(r => (
                                    <tr key={r.Period}>
                                        <td>{r.Period}</td>
                                        <td>{r.PaymentCount}</td>
                                        <td>{formatMoney(r.TotalCollected)}</td>
                                        <td>
                                            <div className="progress" style={{ height: "10px" }}>
                                                <div className="progress-bar bg-success"
                                                    style={{ width: `${(Number(r.TotalCollected) / maxCollected) * 100}%` }} />
                                            </div>
                                        </td>
                                        <td>{formatMoney(r.RunningTotal)}</td>
                                    </tr>
                                ))}
                                {collections.length === 0 && (
                                    <tr><td colSpan="5" className="text-center text-muted p-4">
                                        No collections found for the selected period.
                                    </td></tr>
                                )}
                            </tbody>
                        </table>
                    )}

                    {tab === "outstanding" && (
                        <table className="table table-hover align-middle mb-0">
                            <thead className="table-light">
                                <tr>
                                    <th>Patient</th>
                                    <th>Treatment</th>
                                    <th>Agreed</th>
                                    <th>Paid</th>
                                    <th>Remaining</th>
                                    <th className="no-print"></th>
                                </tr>
                            </thead>
                            <tbody>
                                {outstanding.map(r => (
                                    <tr key={r.TreatmentID}>
                                        <td>
                                            {r.PatientName}
                                            <small className="text-muted d-block">{r.PatientCode}</small>
                                        </td>
                                        <td>{r.TypeName}</td>
                                        <td>{formatMoney(r.AgreedAmount)}</td>
                                        <td>{formatMoney(r.TotalPaid)}</td>
                                        <td className="fw-bold text-danger">{formatMoney(r.RemainingBalance)}</td>
                                        <td className="no-print">
                                            <Link to={`/patients/view/${r.PatientID}`}
                                                className="btn btn-sm btn-outline-primary">View</Link>
                                        </td>
                                    </tr>
                                ))}
                                {outstanding.length === 0 && (
                                    <tr><td colSpan="6" className="text-center text-muted p-4">
                                        No outstanding balances.
                                    </td></tr>
                                )}
                            </tbody>
                        </table>
                    )}

                    {tab === "category" && (
                        <table className="table table-hover align-middle mb-0">
                            <thead className="table-light">
                                <tr>
                                    <th>Rank</th>
                                    <th>Treatment Type</th>
                                    <th>Treatments</th>
                                    <th>Agreed</th>
                                    <th>Collected</th>
                                    <th>Outstanding</th>
                                </tr>
                            </thead>
                            <tbody>
                                {category.map(r => (
                                    <tr key={r.TypeName}>
                                        <td>#{r.CollectionRank}</td>
                                        <td>{r.TypeName}</td>
                                        <td>{r.TreatmentCount}</td>
                                        <td>{formatMoney(r.TotalAgreed)}</td>
                                        <td className="text-success">{formatMoney(r.TotalPaid)}</td>
                                        <td className="text-danger">{formatMoney(r.Outstanding)}</td>
                                    </tr>
                                ))}
                                {category.length === 0 && (
                                    <tr><td colSpan="6" className="text-center text-muted p-4">
                                        No treatment data available.
                                    </td></tr>
                                )}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
}
