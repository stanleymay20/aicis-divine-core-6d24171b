import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { PageBoundary } from "@/components/ui/page-boundary";
import { IntelligenceMemoryProvider } from "@/contexts/IntelligenceMemoryContext";
import { DemoModeProvider } from "@/contexts/DemoModeContext";
import { ExecutiveModeProvider } from "@/contexts/ExecutiveModeContext";
import { DemoBanner } from "@/components/demo/DemoBanner";
import { DegradedModeBanner } from "@/components/live/DegradedModeBanner";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AICISLayout } from "@/components/aicis/AICISLayout";
import ScrollToTop from "@/components/ScrollToTop";
import { RouteSEO } from "@/components/RouteSEO";
import { Loader2 } from "lucide-react";
import { AuthProvider } from "@/hooks/useAuth";

import Landing from "./pages/Landing";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";

const WorldWorkspace = lazy(() => import("./pages/WorldWorkspace"));
const Situations = lazy(() => import("./pages/Situations"));
const PlanetaryCommandCenter = lazy(() => import("./pages/PlanetaryCommandCenter"));
const MorningBrief = lazy(() => import("./pages/MorningBrief"));
const AccountSecurity = lazy(() => import("./pages/AccountSecurity"));
const OpportunityRadar = lazy(() => import("./pages/OpportunityRadar"));
const LiveCommandFeed = lazy(() => import("./pages/LiveCommandFeed"));
const Decisions = lazy(() => import("./pages/Decisions"));
const DecisionOperations = lazy(() => import("./pages/DecisionOperations"));
const DailyEvidenceOps = lazy(() => import("./pages/DailyEvidenceOps"));
const EvidenceCommand = lazy(() => import("./pages/EvidenceCommand"));
const GovernanceHub = lazy(() => import("./pages/GovernanceHub"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const CountryDeepDivePage = lazy(() => import("./pages/CountryDeepDivePage"));
const ResolutionExplorer = lazy(() => import("./pages/ResolutionExplorer"));
const GeospatialLab = lazy(() => import("./pages/GeospatialLab"));
const Watchlist = lazy(() => import("./pages/Watchlist"));
const LearningIntelligence = lazy(() => import("./pages/LearningIntelligence"));
const RiskAtlasPage = lazy(() => import("./pages/RiskAtlasPage"));
const RelevancePreferences = lazy(() => import("./pages/RelevancePreferences"));
const Advanced = lazy(() => import("./pages/Advanced"));

const Terms = lazy(() => import("./pages/Terms"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Residency = lazy(() => import("./pages/Residency"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const MinisterBrief = lazy(() => import("./pages/MinisterBrief"));
const FederationAdmin = lazy(() => import("./pages/FederationAdmin"));

const SignalValidation = lazy(() => import("./pages/SignalValidation"));
const OperationalTruth = lazy(() => import("./pages/OperationalTruth"));
const SystemStatus = lazy(() => import("./pages/SystemStatus"));
const InfraOps = lazy(() => import("./pages/InfraOps"));
const DeveloperPortal = lazy(() => import("./pages/DeveloperPortal"));
const ForecastValidation = lazy(() => import("./pages/ForecastValidation"));
const Status = lazy(() => import("./pages/Status"));
const SystemPulse = lazy(() => import("./pages/SystemPulse"));
const RegionDrillDown = lazy(() => import("./pages/RegionDrillDown"));
const RegisterNode = lazy(() => import("./pages/RegisterNode"));
const Accumulation = lazy(() => import("./pages/Accumulation"));
const TrainingDataset = lazy(() => import("./pages/TrainingDataset"));
const RiskRanking = lazy(() => import("./pages/RiskRanking"));
const LearningLoop = lazy(() => import("./pages/LearningLoop"));
const IntelligenceEngine = lazy(() => import("./pages/IntelligenceEngine"));
const PlanetaryIntelligence = lazy(() => import("./pages/PlanetaryIntelligence"));
const PlanetaryGraphExplorer = lazy(() => import("./pages/PlanetaryGraphExplorer"));
const Simulation = lazy(() => import("./pages/Simulation"));
const Predictions = lazy(() => import("./pages/Predictions"));
const ApiAudit = lazy(() => import("./pages/ApiAudit"));
const LocalEvents = lazy(() => import("./pages/LocalEvents"));
const ExportCenter = lazy(() => import("./pages/ExportCenter"));
const ExportLayer = lazy(() => import("./pages/ExportLayer"));
const LiveSignalStream = lazy(() => import("./pages/LiveSignalStream"));
const CoverageEquity = lazy(() => import("./pages/CoverageEquity"));
const PilotTruthFeed = lazy(() => import("./pages/PilotTruthFeed"));
const DataPipeline = lazy(() => import("./pages/DataPipeline"));
const OutcomeCockpit = lazy(() => import("./pages/OutcomeCockpit"));
const SystemCatalog = lazy(() => import("./pages/SystemCatalog"));
const AnalystDashboard = lazy(() => import("./pages/AnalystDashboard"));
const DataIntegrity = lazy(() => import("./pages/DataIntegrity"));
const Upgrade = lazy(() => import("./pages/Upgrade"));
const SpatialCockpit = lazy(() => import("./pages/SpatialCockpit"));

const LazyFallback = () => (
  <div className="flex items-center justify-center min-h-screen bg-background">
    <Loader2 className="h-8 w-8 animate-spin text-primary" />
  </div>
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 10_000),
      refetchOnWindowFocus: false,
    },
    mutations: { retry: 1 },
  },
});

const Lazy = ({ children }: { children: React.ReactNode }) => (
  <Suspense fallback={<LazyFallback />}>
    <PageBoundary>{children}</PageBoundary>
  </Suspense>
);

import type { AccessTier } from "@/hooks/useUserTier";

type OperationalRole = "admin" | "operator" | "analyst";

const Protected = ({
  children,
  tier,
  role,
}: {
  children: React.ReactNode;
  tier?: AccessTier;
  role?: OperationalRole;
}) => (
  <ProtectedRoute requiredTier={tier} requiredRole={role}>
    <Lazy>{children}</Lazy>
  </ProtectedRoute>
);

const Shell = ({
  children,
  tier,
  role,
}: {
  children: React.ReactNode;
  tier?: AccessTier;
  role?: OperationalRole;
}) => (
  <ProtectedRoute requiredTier={tier} requiredRole={role}>
    <AICISLayout>
      <div className="overflow-y-auto h-full flex flex-col">
        <Lazy>{children}</Lazy>
      </div>
    </AICISLayout>
  </ProtectedRoute>
);

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <ScrollToTop />
            <RouteSEO />
            <DemoModeProvider>
            <ExecutiveModeProvider>
            <IntelligenceMemoryProvider>
              <DegradedModeBanner />
              <DemoBanner />
              <Routes>
                <Route path="/" element={<PageBoundary><Landing /></PageBoundary>} />
                <Route path="/app" element={<PageBoundary><Index /></PageBoundary>} />
                <Route path="/index" element={<PageBoundary><Index /></PageBoundary>} />
                <Route path="/auth" element={<PageBoundary><Auth /></PageBoundary>} />
                <Route path="/terms" element={<Lazy><Terms /></Lazy>} />
                <Route path="/privacy" element={<Lazy><Privacy /></Lazy>} />
                <Route path="/residency" element={<Lazy><Residency /></Lazy>} />
                <Route path="/reset-password" element={<Lazy><ResetPassword /></Lazy>} />
                <Route path="/status" element={<Lazy><Status /></Lazy>} />
                <Route path="/upgrade" element={<Lazy><Upgrade /></Lazy>} />

                <Route path="/world" element={<Shell><WorldWorkspace /></Shell>} />
                <Route path="/situations" element={<Shell><Situations /></Shell>} />
                <Route path="/command-center" element={<Shell><PlanetaryCommandCenter /></Shell>} />
                <Route path="/spatial-cockpit" element={<Protected><SpatialCockpit /></Protected>} />
                <Route path="/cockpit" element={<Protected><SpatialCockpit /></Protected>} />
                <Route path="/account/security" element={<Shell><AccountSecurity /></Shell>} />
                <Route path="/morning-brief" element={<Protected><MorningBrief /></Protected>} />
                <Route path="/opportunities" element={<Shell><OpportunityRadar /></Shell>} />
                <Route path="/live" element={<Protected><LiveCommandFeed /></Protected>} />
                <Route path="/live-signals" element={<Protected><LiveCommandFeed /></Protected>} />
                <Route path="/live-stream" element={<Shell><LiveSignalStream /></Shell>} />
                <Route path="/coverage-equity" element={<Shell><CoverageEquity /></Shell>} />
                <Route path="/decision-ops" element={<Protected><DecisionOperations /></Protected>} />
                <Route path="/decisions" element={<Protected><Decisions /></Protected>} />
                <Route path="/evidence-command" element={<Protected><EvidenceCommand /></Protected>} />
                <Route path="/governance" element={<Protected><GovernanceHub /></Protected>} />
                <Route path="/admin" element={<Protected role="admin"><AdminDashboard /></Protected>} />
                <Route path="/deepdive/:iso3" element={<Protected><CountryDeepDivePage /></Protected>} />
                <Route path="/resolution" element={<Protected><ResolutionExplorer /></Protected>} />
                <Route path="/geospatial-lab" element={<Shell><GeospatialLab /></Shell>} />
                <Route path="/watchlist" element={<Protected><Watchlist /></Protected>} />
                <Route path="/learning" element={<Protected><LearningIntelligence /></Protected>} />
                <Route path="/risk-atlas" element={<Shell><RiskAtlasPage /></Shell>} />
                <Route path="/relevance-preferences" element={<Shell><RelevancePreferences /></Shell>} />
                <Route path="/advanced" element={<Protected><Advanced /></Protected>} />
                <Route path="/more" element={<Protected><Advanced /></Protected>} />
                <Route path="/daily-evidence-ops" element={<Protected><DailyEvidenceOps /></Protected>} />
                <Route path="/signal-validation" element={<Protected><SignalValidation /></Protected>} />
                <Route path="/operational-truth" element={<Protected><OperationalTruth /></Protected>} />
                <Route path="/system-status" element={<Protected><SystemStatus /></Protected>} />
                <Route path="/infra-ops" element={<Protected role="operator"><InfraOps /></Protected>} />
                <Route path="/developers" element={<Protected><DeveloperPortal /></Protected>} />
                <Route path="/forecast-validation" element={<Shell><ForecastValidation /></Shell>} />
                <Route path="/system-pulse" element={<Shell><SystemPulse /></Shell>} />
                <Route path="/atlas/region/:id" element={<Shell><RegionDrillDown /></Shell>} />
                <Route path="/register-node" element={<Shell><RegisterNode /></Shell>} />
                <Route path="/accumulation" element={<Shell><Accumulation /></Shell>} />
                <Route path="/training-dataset" element={<Shell><TrainingDataset /></Shell>} />
                <Route path="/risk-ranking" element={<Protected tier="sovereign"><RiskRanking /></Protected>} />
                <Route path="/learning-loop" element={<Protected tier="sovereign"><LearningLoop /></Protected>} />
                <Route path="/intelligence-engine" element={<Shell tier="sovereign"><IntelligenceEngine /></Shell>} />
                <Route path="/planetary-intelligence" element={<Shell tier="sovereign"><PlanetaryIntelligence /></Shell>} />
                <Route path="/planetary-graph" element={<Shell tier="sovereign"><PlanetaryGraphExplorer /></Shell>} />
                <Route path="/simulation" element={<Protected tier="sovereign"><Simulation /></Protected>} />
                <Route path="/predictions" element={<Protected tier="sovereign"><Predictions /></Protected>} />
                <Route path="/api-audit" element={<Protected tier="enterprise"><ApiAudit /></Protected>} />
                <Route path="/local-events" element={<Shell><LocalEvents /></Shell>} />
                <Route path="/local-events/:iso3" element={<Shell><LocalEvents /></Shell>} />
                <Route path="/local-events/:iso3/:locality" element={<Shell><LocalEvents /></Shell>} />
                <Route path="/admin/export-center" element={<Protected role="admin"><ExportCenter /></Protected>} />
                <Route path="/export-center" element={<Protected><ExportCenter /></Protected>} />
                <Route path="/data-export" element={<Protected><ExportCenter /></Protected>} />
                <Route path="/export-layer" element={<Protected tier="enterprise"><ExportLayer /></Protected>} />
                <Route path="/exports" element={<Protected tier="enterprise"><ExportLayer /></Protected>} />
                <Route path="/quantivis-exports" element={<Protected tier="enterprise"><ExportLayer /></Protected>} />
                <Route path="/pilot-truth" element={<Shell><PilotTruthFeed /></Shell>} />
                <Route path="/data-pipeline" element={<Shell role="operator"><DataPipeline /></Shell>} />
                <Route path="/outcome-cockpit" element={<Shell><OutcomeCockpit /></Shell>} />
                <Route path="/system-catalog" element={<Shell><SystemCatalog /></Shell>} />
                <Route path="/analyst" element={<Shell><AnalystDashboard /></Shell>} />
                <Route path="/analyst-dashboard" element={<Shell><AnalystDashboard /></Shell>} />
                <Route path="/data-integrity" element={<Protected role="operator"><DataIntegrity /></Protected>} />
                <Route path="/brief/today" element={<Protected><MinisterBrief /></Protected>} />
                <Route path="/federation-admin" element={<Protected role="admin"><FederationAdmin /></Protected>} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </IntelligenceMemoryProvider>
            </ExecutiveModeProvider>
            </DemoModeProvider>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
