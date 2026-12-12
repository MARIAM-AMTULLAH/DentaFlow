
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { formatMoney } from "../utils/auth";

function Dashboard() {

    const [summary, setSummary] = useState({
        TotalPatients: 0,
        ActivePatients: 0,
        TotalTreatments: 0,
        TotalExpenses: 0
    });

    const [financial, setFinancial] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                const response = await api.get("/dashboard/summary");

                if (response.data.success) {
                    setSummary(response.data.summary);
                }

            } catch (err) {
                console.error("Dashboard API error:", err);

                setError(
                    "Unable to load dashboard data. Please check your backend."
                );

            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();

        // Financial data is only available to Administrator / Receptionist
        api.get("/dashboard/financial")
            .then(res => setFinancial(res.data))
            .catch(() => setFinancial(null));
    }, []);

    const cards = [
        {
            title: "Total Patients",
            value: summary.TotalPatients,
            icon: "bi-people",
            description: "All registered patients"
        },
        {
            title: "Active Patients",
            value: summary.ActivePatients,
            icon: "bi-person-check",
            description: "Currently active records"
        },
        {
            title: "Total Treatments",
            value: summary.TotalTreatments,
            icon: "bi-clipboard2-pulse",
            description: "All recorded treatments"
        },
        {
            title: "Total Expenses",
            value: `Rs. ${Number(summary.TotalExpenses).toLocaleString("en-PK")}`,
            icon: "bi-wallet2",
            description: "Recorded clinic expenses"
        }
    ];

    if (financial) {
        cards.push(
            {
                title: "Total Collections",
                value: formatMoney(financial.totals.TotalCollections),
                icon: "bi-cash-stack",
                description: "Valid payments received"
            },
            {
                title: "Outstanding Balance",
                value: formatMoney(financial.totals.OutstandingBalance),
                icon: "bi-hourglass-split",
                description: "Still to be collected"
            },
            {
                title: "Ongoing Treatments",
                value: financial.totals.OngoingTreatments,
                icon: "bi-activity",
                description: `${financial.totals.CompletedTreatments} completed`
            }
        );
    }

    const monthly = financial?.monthly || [];
    const maxMonthly = Math.max(1, ...monthly.map(m => Number(m.TotalCollected)));

    return (
        <div>

            <div className="page-heading">
                <div>
                    <h2>Dashboard</h2>
                    <p>
                        Welcome to your DentaFlow management dashboard.
                    </p>
                </div>
            </div>

            {error && (
                <div className="alert alert-danger">
                    {error}
                </div>
            )}

            {loading ? (
                <div className="text-center p-5">
                    <div className="spinner-border text-success"></div>
                    <p className="mt-2">Loading dashboard...</p>
                </div>
            ) : (

                <div className="row g-4">

                    {cards.map((card) => (

                        <div
                            className="col-12 col-md-6 col-xl-3"
                            key={card.title}
                        >

                            <div className="dashboard-card">

                                <div className="card-top">

                                    <div>
                                        <p>{card.title}</p>
                                        <h3>{card.value}</h3>
                                    </div>

                                    <div className="card-icon">
                                        <i className={`bi ${card.icon}`}></i>
                                    </div>

                                </div>

                                <small>{card.description}</small>

                            </div>

                        </div>

                    ))}

                </div>
            )}

            <div className="row g-4 mt-2">

                <div className="col-12 col-lg-8">

                    <div className="content-card">

                        <h5>Monthly Collection</h5>

                        {monthly.length === 0 ? (
                            <div className="empty-chart">
                                <i className="bi bi-bar-chart-line"></i>
                                <p>No collections recorded yet.</p>
                            </div>
                        ) : (
                            <div className="mini-chart">
                                {monthly.map(m => (
                                    <div className="mini-bar-col" key={m.Period}>
                                        <small>{formatMoney(m.TotalCollected)}</small>
                                        <div className="mini-bar"
                                            style={{ height: `${(Number(m.TotalCollected) / maxMonthly) * 150}px` }} />
                                        <small className="text-muted">{m.Period}</small>
                                    </div>
                                ))}
                            </div>
                        )}

                    </div>

                </div>

                <div className="col-12 col-lg-4">

                    <div className="content-card">

                        <h5>Upcoming Installments</h5>

                        {financial?.upcomingInstallments?.length ? (
                            <ul className="list-unstyled mb-0">
                                {financial.upcomingInstallments.map(i => (
                                    <li key={i.ScheduleID} className="d-flex justify-content-between py-2 border-bottom">
                                        <span>
                                            {i.PatientName}
                                            <small className="text-muted d-block">
                                                {new Date(i.DueDate).toLocaleDateString()}
                                            </small>
                                        </span>
                                        <strong>{formatMoney(i.DueAmount)}</strong>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <div className="empty-chart">
                                <i className="bi bi-calendar3"></i>
                                <p>No upcoming installments.</p>
                            </div>
                        )}

                    </div>

                </div>

                {financial && (
                    <div className="col-12">
                        <div className="content-card">
                            <div className="d-flex justify-content-between align-items-center">
                                <h5>Recent Payments</h5>
                                <Link to="/payments" className="small">View all</Link>
                            </div>

                            <table className="table align-middle mb-0">
                                <tbody>
                                    {financial.recentPayments.map(p => (
                                        <tr key={p.PaymentID}>
                                            <td>{p.PatientName}</td>
                                            <td>{p.PaymentMethod}</td>
                                            <td>{new Date(p.PaymentDate).toLocaleDateString()}</td>
                                            <td className="text-end fw-bold text-success">
                                                {formatMoney(p.Amount)}
                                            </td>
                                        </tr>
                                    ))}
                                    {financial.recentPayments.length === 0 && (
                                        <tr><td className="text-muted text-center">No payments yet.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

            </div>

        </div>
    );
}

export default Dashboard;
