import { render, screen, waitFor } from "@testing-library/react";
import Offers from "../pages/Offers";
import * as auth from "../utils/auth";

// mock Sidebar
jest.mock("../components/Sidebar", () => ({
  __esModule: true,
  default: () => <div data-testid="sidebar">Sidebar</div>,
}));

// mock Auth
jest.mock("../utils/auth", () => ({
  getToken: jest.fn(() => "fake-token"),
}));

// mock Lucide Icons
jest.mock("lucide-react", () => ({
  DollarSign: () => <div data-testid="icon-dollar" />,
  Percent: () => <div data-testid="icon-percent" />,
  Target: () => <div data-testid="icon-target" />,
  Send: () => <div data-testid="icon-send" />,
  CalendarClock: () => <div data-testid="icon-clock" />,
}));

// mock Recharts
jest.mock("recharts", () => {
  const OriginalModule = jest.requireActual("recharts");
  return {
    ...OriginalModule,
    ResponsiveContainer: ({ children }) => (
      <div style={{ width: 800, height: 800 }}>{children}</div>
    ),
  };
});

// mock Data
const MOCK_KPIS = {
  totalAcceptedValue: 150000,
  offersSentLast30d: 82,
  conversionRateLast30d: 24.5,
  avgTimeToCloseDays: 14,
  topSalesRep: "Kate Russell",
  topSalesRepAcceptedValue: 88000,
};

const MOCK_TABLE = [
  {
    uuid: "1",
    referenceId: "OFF-1001",
    customerName: "Acme Corp",
    salesPersonName: "Kate Russell",
    status: 3, // Accepted
    expiresAt: "2025-12-31T23:59:59",
    totalValue: 50000,
    currency: "EUR",
  },
];

const MOCK_REVENUE_CHART = [
  { name: "Kate R.", Revenue: 150000 },
  { name: "John D.", Revenue: 120000 },
];

const MOCK_TREND_CHART = [
  { month: "Jan", Sent: 10, Accepted: 5 },
  { month: "Feb", Sent: 12, Accepted: 6 },
];

describe("Offers Page", () => {
  beforeEach(() => {
    global.fetch = jest.fn((url) => {
      if (url.includes("/offers/kpis")) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(MOCK_KPIS),
        });
      }
      if (url.includes("/offers/charts/revenue-by-salesrep")) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(MOCK_REVENUE_CHART),
        });
      }
      if (url.includes("/offers/charts/sent-vs-accepted")) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(MOCK_TREND_CHART),
        });
      }
      if (url.includes("/offers")) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(MOCK_TABLE),
        });
      }
      return Promise.reject(new Error("Unknown URL"));
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("shows loading state initially", async () => {
    global.fetch.mockImplementation(() => new Promise(() => {}));
    render(<Offers />);
    expect(screen.getByText(/Loading/i)).toBeInTheDocument();
  });

  it("renders KPIs and table data correctly", async () => {
    render(<Offers />);

    // wait for data to load
    await waitFor(() => {
      expect(screen.getByText(/150\.000\s?€/)).toBeInTheDocument();
    });

    // check other KPIs
    expect(screen.getByText("82")).toBeInTheDocument();
    expect(screen.getByText("24.5%")).toBeInTheDocument();
    expect(screen.getByText("14 Days")).toBeInTheDocument();
    
    // check sales rep name (appears twice)
    expect(screen.getAllByText("Kate Russell").length).toBeGreaterThan(0);

    // check Table Data
    expect(screen.getByText("OFF-1001")).toBeInTheDocument();
    expect(screen.getByText("Acme Corp")).toBeInTheDocument();
    expect(screen.getByText("Accepted")).toBeInTheDocument();
  });

  it("handles empty data gracefully", async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => [],
    });

    render(<Offers />);

    await waitFor(() => {
      expect(screen.getByText(/No offers found/i)).toBeInTheDocument();
    });
  });
});