import React, { useEffect, useState } from 'react';
import { ErpProvider, useErp } from './context/ErpContext';
import { Layout } from './components/Layout';
import { LoginPage } from './components/LoginPage';
import {
  LEGAL_POLICY_EVENT,
  LegalPolicyStandalonePage,
  navigateToLegalPolicy,
  PolicyKey,
  resolveLegalPolicyFromPath,
} from './components/LegalPoliciesSection';
import { navigateToPortal } from './lib/portals';
import { OverviewPage } from './components/OverviewPage';
import { CustomerTabletPage } from './components/CustomerTabletPage';
import { PosPage } from './components/PosPage';
// import { TablesPage } from './components/TablesPage'; // Tables module commented out for common order flow
import { KdsPage } from './components/KdsPage';
import { TokenDisplayPage } from './components/TokenDisplayPage';
import { ProductionPage } from './components/ProductionPage';
import { DispatchPage } from './components/DispatchPage';
import { MastersBomPage } from './components/MastersBomPage';
import { CategoryUnitGstPage } from './components/CategoryUnitGstPage';
import { ProcurementPage } from './components/ProcurementPage';
import { InventoryPage } from './components/InventoryPage';
// import { EmployeesPage } from './components/EmployeesPage';
import { ExpensesPage } from './components/ExpensesPage';
// import { FinancePage } from './components/FinancePage';
import { ReportsPage } from './components/ReportsPage';
// import { AccessControlPage } from './components/AccessControlPage';

const ErpRouter: React.FC = () => {
  const { isAuthenticated, activeSection, activePortal, effectiveAllowedSections } = useErp();
  const [legalPolicy, setLegalPolicy] = useState<PolicyKey | null>(() =>
    resolveLegalPolicyFromPath(window.location.pathname)
  );

  useEffect(() => {
    const syncRoute = () => {
      setLegalPolicy(resolveLegalPolicyFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener(LEGAL_POLICY_EVENT, syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener(LEGAL_POLICY_EVENT, syncRoute);
    };
  }, []);

  if (legalPolicy) {
    return (
      <LegalPolicyStandalonePage
        policyKey={legalPolicy}
        onSelectPolicy={(key) => navigateToLegalPolicy(key)}
        onBackHome={() => {
          navigateToLegalPolicy(null);
          navigateToPortal('tablet');
        }}
      />
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  const safeSection = effectiveAllowedSections.includes(activeSection)
    ? activeSection
    : (effectiveAllowedSections[0] ?? activePortal.defaultSection);

  const renderSection = () => {
    switch (safeSection) {
      case 'overview':
        return <OverviewPage />;
      case 'tablet-order':
        return <CustomerTabletPage />;
      case 'pos':
        return <PosPage />;
      // case 'tables':
      //   return <TablesPage />;
      case 'kds':
        return <KdsPage />;
      case 'token-display':
        return <TokenDisplayPage />;
      case 'production':
        return <ProductionPage />;
      case 'dispatch':
        return <DispatchPage />;
      case 'menu-master':
        return <MastersBomPage mode="MENU" />;
      case 'kitchen-master':
        return <MastersBomPage mode="KITCHEN" />;
      case 'masters-bom':
        return <MastersBomPage mode="ITEMS" />;
      case 'category-master':
        return <CategoryUnitGstPage mode="CATEGORIES" />;
      case 'unit-master':
        return <CategoryUnitGstPage mode="UNITS" />;
      case 'gst-master':
        return <CategoryUnitGstPage mode="GST" />;
      case 'supplier-master':
        return <CategoryUnitGstPage mode="SUPPLIERS" />;
      case 'procurement':
        return <ProcurementPage />;
      case 'inventory':
        return <InventoryPage />;
      // case 'employees':
      //   return <EmployeesPage />;
      case 'expenses':
        return <ExpensesPage />;
      // case 'finance':
      //   return <FinancePage />;
      case 'reports':
        return <ReportsPage />;
      // case 'access':
      //   return <AccessControlPage />;
      default:
        return <OverviewPage />;
    }
  };

  return <Layout>{renderSection()}</Layout>;
};

export function App() {
  return (
    <ErpProvider>
      <ErpRouter />
    </ErpProvider>
  );
}

export default App;
