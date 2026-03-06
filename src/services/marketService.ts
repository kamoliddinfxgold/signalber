/**
 * Market Service to fetch real-time prices from Finnhub
 */

const FINNHUB_BASE_URL = 'https://finnhub.io/api/v1';
const API_KEY = process.env.FINNHUB_API_KEY || 'd6l4199r01qptf3onui0d6l4199r01qptf3onuig'; // Using provided key as fallback

export async function getRealTimePrice(pair: string): Promise<number> {
  // Map pairs to Finnhub symbols
  const symbolMap: Record<string, string> = {
    'XAU/USD': 'OANDA:XAU_USD',
    'EUR/USD': 'OANDA:EUR_USD'
  };

  const symbol = symbolMap[pair] || pair;
  
  try {
    const response = await fetch(`${FINNHUB_BASE_URL}/quote?symbol=${symbol}&token=${API_KEY}`);
    const data = await response.json();
    
    // Finnhub returns 'c' for current price
    if (data && data.c) {
      return data.c;
    }
    
    // If quote fails, try forex/candles or similar if needed, but quote is standard
    return 0;
  } catch (error) {
    console.error(`Error fetching price for ${pair}:`, error);
    return 0;
  }
}
