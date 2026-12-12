
import { BrowserRouter, Routes, Route } from "react-router-dom";

import MainLayout from "./components/MainLayout";
import PatientDetails from "./pages/PatientDetails";
import Dashboard from "./pages/Dashboard";
import Patients from "./pages/Patients";
import AddPatient from "./pages/AddPatient";
import EditPatient from "./pages/EditPatient";
import NotFound from "./pages/NotFound";
import Treatments from "./pages/Treatments";
import AddTreatment from "./pages/AddTreatment";
import EditTreatment from "./pages/EditTreatment";
import TreatmentDetails from "./pages/TreatmentDetails";
import Installments from "./pages/Installments";
import InstallmentForm from "./pages/InstallmentForm";
import Payments from "./pages/Payments";
import AddPayment from "./pages/AddPayment";
import PaymentDetails from "./pages/PaymentDetails";
import Users from "./pages/Users";
import AddUser from "./pages/AddUser";
import EditUser from "./pages/EditUser";
import Staff from "./pages/Staff";
import AddStaff from "./pages/AddStaff";
import Expenses from "./pages/Expenses";
import AddExpense from "./pages/AddExpense";
import EditExpense from "./pages/EditExpense";
import ExpenseDetails from "./pages/ExpenseDetails";
import EditStaff from "./pages/EditStaff";
import StaffDetails from "./pages/StaffDetails";
import PaymentReceipt from "./pages/PaymentReceipt";
import Reports from "./pages/Reports";
import ActivityLogs from "./pages/ActivityLogs";
import Login from "./pages/Login";
import Settings from "./pages/Settings";
import { RequireAuth, RequireRole } from "./components/ProtectedRoute";

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/login" element={<Login />} />

                <Route element={<RequireAuth />}>
                <Route element={<MainLayout />}>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/patients" element={<Patients />} />
                    <Route path="/patients/add" element={<AddPatient />} />
                    <Route path="/patients/edit/:id" element={<EditPatient />} />
                    <Route path="/patients/view/:id" element={<PatientDetails />} />

                    <Route path="/settings" element={<Settings />} />

                    <Route path="/treatments" element={<Treatments />} />
                    <Route path="/treatments/add" element={<AddTreatment />} />
                    <Route path="/treatments/edit/:id" element={<EditTreatment />} />
                    <Route path="/treatments/view/:id" element={<TreatmentDetails />} />

                    {/* Administrator + Receptionist */}
                    <Route element={<RequireRole roles={["Administrator", "Receptionist"]} />}>
                        <Route path="/installments" element={<Installments />} />
                        <Route path="/installments/add" element={<InstallmentForm />} />
                        <Route path="/installments/edit/:id" element={<InstallmentForm />} />

                        <Route path="/payments" element={<Payments />} />
                        <Route path="/payments/add" element={<AddPayment />} />
                        <Route path="/payments/view/:id" element={<PaymentDetails />} />
                        <Route path="/payments/receipt/:id" element={<PaymentReceipt />} />

                        <Route path="/expenses" element={<Expenses />} />
                        <Route path="/expenses/add" element={<AddExpense />} />
                        <Route path="/expenses/edit/:id" element={<EditExpense />} />
                        <Route path="/expenses/view/:id" element={<ExpenseDetails />} />
                    </Route>

                    {/* Administrator only */}
                    <Route element={<RequireRole roles={["Administrator"]} />}>
                        <Route path="/users" element={<Users />} />
                        <Route path="/users/add" element={<AddUser />} />
                        <Route path="/users/edit/:id" element={<EditUser />} />

                        <Route path="/staff" element={<Staff />} />
                        <Route path="/staff/add" element={<AddStaff />} />
                        <Route path="/staff/edit/:id" element={<EditStaff />} />
                        <Route path="/staff/view/:id" element={<StaffDetails />} />

                        <Route path="/reports" element={<Reports />} />
                        <Route path="/logs" element={<ActivityLogs />} />
                    </Route>

                    <Route path="*" element={<NotFound />} />
                </Route>
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;
