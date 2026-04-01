import { render, screen, waitFor } from "@testing-library/react";
import DashboardTV from "../pages/DashboardTV";
import * as auth from "../utils/auth";

const BASE_URL = import.meta.env.VITE_BASE_URL;

beforeAll(() => {
   jest.spyOn(console, "log").mockImplementation(() => { });
});
afterAll(() => {
   console.log.mockRestore();
});

// Mock getToken
jest.mock("../utils/auth", () => ({
   getToken: jest.fn(() => "fake-token"),
}));

jest.mock("recharts", () => {
   const OriginalRecharts = jest.requireActual("recharts");
   return {
      ...OriginalRecharts,
      ResponsiveContainer: ({ children }) => <div>{children}</div>,
   };
});

beforeEach(() => {
   global.fetch = jest.fn(() =>
      Promise.resolve({
         ok: true,
         json: () =>
            Promise.resolve({
               weekly: [],
               summary: { totalOffers: 0, totalValue: 0, leadTime: 0 },
               topSalesmen: [],
               topCountries: [],
               offersPerVehicle30: [],
            }),
      })
   );
});

afterEach(() => {
   jest.clearAllMocks();
});

describe("DashboardTV Component", () => {
   it("should call getToken and fetch dashboard data on mount", async () => {
      const mockToken = "mocked-token";
      auth.getToken.mockReturnValue(mockToken);

      const mockResponse = {
         weekly: [
            { week: "2025-W01", offers: 10, value: 25000 },
            { week: "2025-W02", offers: 20, value: 40000 },
         ],
         summary: { totalOffers: 30, totalValue: 65000, leadTime: 5 },
         topSalesmen: [
            { name: "Alice", offers: 12, value: 30000 },
            { name: "Bob", offers: 8, value: 20000 },
         ],
         topCountries: [
            { name: "Germany", offers: 15, value: 35000 },
            { name: "France", offers: 10, value: 25000 },
         ],
         offersPerVehicle30: [
            { vehicleOffers: { SUV: 3, Sedan: 5 } },
            { vehicleOffers: { SUV: 2, Sedan: 1 } },
         ],
      };

      fetch.mockResolvedValueOnce({
         ok: true,
         json: async () => mockResponse,
      });

      render(<DashboardTV />);

      expect(auth.getToken).toHaveBeenCalledTimes(1);

      await waitFor(() => {
         expect(fetch).toHaveBeenCalledWith(
            `${BASE_URL}/api/dashboard-tv`,
            expect.objectContaining({
               headers: expect.objectContaining({
                  Authorization: `Bearer ${mockToken}`,
                  "Content-Type": "application/json",
               }),
            })
         );
      });

      await waitFor(() => {
         expect(screen.getByText("Total Offers (30d)")).toBeInTheDocument();
         expect(screen.getByText("30")).toBeInTheDocument();
         expect(screen.getByText("Total Value (30d)")).toBeInTheDocument();
         expect(screen.getByText("€65,000")).toBeInTheDocument();
         expect(screen.getByText("Avg Lead Time (30d)")).toBeInTheDocument();
         expect(screen.getByText("5 days")).toBeInTheDocument();
         expect(screen.getByText("Top Country: Germany")).toBeInTheDocument();
      });
   });

   it("should render fallback '-' when topCountries is empty", async () => {
      auth.getToken.mockReturnValue("token");
      fetch.mockResolvedValueOnce({
         ok: true,
         json: async () => ({
            weekly: [],
            summary: { totalOffers: 0, totalValue: 0, leadTime: 0 },
            topSalesmen: [],
            topCountries: [],
            offersPerVehicle30: [],
         }),
      });

      render(<DashboardTV />);

      await waitFor(() => {
         expect(screen.getByText("Top Country: -")).toBeInTheDocument();
      });
   });

   it("should correctly format currency using formatCurrency", () => {
      const { formatCurrency } = jest.requireActual("../pages/DashboardTV.jsx");
      expect(formatCurrency(1000)).toBe("€1,000");
      expect(formatCurrency(null)).toBe("-");
      expect(formatCurrency(undefined)).toBe("-");
   });
});
