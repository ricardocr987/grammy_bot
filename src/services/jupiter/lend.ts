import { redisService } from '../redis';

// Lend API Types based on OpenAPI specification
export interface EarnAmountRequestBody {
  asset: string;
  signer: string;
  amount: string;
}

export interface EarnSharesRequestBody {
  asset: string;
  signer: string;
  shares: string;
}

export interface TransactionResponse {
  transaction: string;
}

export interface AccountMeta {
  pubkey: string;
  isSigner: boolean;
  isWritable: boolean;
}

export interface InstructionResponse {
  programId: string;
  accounts: AccountMeta[];
  data: string;
}

export interface AssetInfo {
  address: string;
  chain_id: string;
  name: string;
  symbol: string;
  decimals: number;
  logo_url: string;
  price: string;
  coingecko_id: string;
}

export interface LiquiditySupplyData {
  modeWithInterest: boolean;
  supply: string;
  withdrawalLimit: string;
  lastUpdateTimestamp: string;
  expandPercent: string;
  expandDuration: string;
  baseWithdrawalLimit: string;
  withdrawableUntilLimit: string;
  withdrawable: string;
}

export interface TokenInfo {
  id: number;
  address: string;
  name: string;
  symbol: string;
  decimals: number;
  assetAddress: string;
  asset: AssetInfo;
  totalAssets: string;
  totalSupply: string;
  convertToShares: string;
  convertToAssets: string;
  rewardsRate: string;
  supplyRate: string;
  totalRate: string;
  rebalanceDifference: string;
  liquiditySupplyData: LiquiditySupplyData;
}

export interface UserPosition {
  token: TokenInfo;
  ownerAddress: string;
  shares: string;
  underlyingAssets: string;
  underlyingBalance: string;
  allowance: string;
}

export interface UserEarningsResponse {
  address: string;
  ownerAddress: string;
  totalDeposits: string;
  totalWithdraws: string;
  totalBalance: string;
  totalAssets: string;
  earnings: string;
}

// API Base URL
const LEND_BASE_URL = 'https://lite-api.jup.ag/lend/v1';

// Helper function to make API requests
async function makeRequest(url: string, options: RequestInit = {}): Promise<any> {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    throw new Error(`Lend API error: ${response.status} ${response.statusText}`);
  }

  return await response.json();
}

// Lend API Functions
export async function depositEarn(request: EarnAmountRequestBody): Promise<TransactionResponse> {
  try {
    const response = await makeRequest(`${LEND_BASE_URL}/earn/deposit`, {
      method: 'POST',
      body: JSON.stringify(request),
    });
    return response;
  } catch (error) {
    console.error('Error creating earn deposit transaction:', error);
    throw error;
  }
}

export async function withdrawEarn(request: EarnAmountRequestBody): Promise<TransactionResponse> {
  try {
    const response = await makeRequest(`${LEND_BASE_URL}/earn/withdraw`, {
      method: 'POST',
      body: JSON.stringify(request),
    });
    return response;
  } catch (error) {
    console.error('Error creating earn withdraw transaction:', error);
    throw error;
  }
}

export async function mintEarn(request: EarnSharesRequestBody): Promise<TransactionResponse> {
  try {
    const response = await makeRequest(`${LEND_BASE_URL}/earn/mint`, {
      method: 'POST',
      body: JSON.stringify(request),
    });
    return response;
  } catch (error) {
    console.error('Error creating earn mint transaction:', error);
    throw error;
  }
}

export async function redeemEarn(request: EarnSharesRequestBody): Promise<TransactionResponse> {
  try {
    const response = await makeRequest(`${LEND_BASE_URL}/earn/redeem`, {
      method: 'POST',
      body: JSON.stringify(request),
    });
    return response;
  } catch (error) {
    console.error('Error creating earn redeem transaction:', error);
    throw error;
  }
}

export async function getDepositInstructions(request: EarnAmountRequestBody): Promise<InstructionResponse> {
  try {
    const response = await makeRequest(`${LEND_BASE_URL}/earn/deposit-instructions`, {
      method: 'POST',
      body: JSON.stringify(request),
    });
    return response;
  } catch (error) {
    console.error('Error getting deposit instructions:', error);
    throw error;
  }
}

export async function getWithdrawInstructions(request: EarnAmountRequestBody): Promise<InstructionResponse> {
  try {
    const response = await makeRequest(`${LEND_BASE_URL}/earn/withdraw-instructions`, {
      method: 'POST',
      body: JSON.stringify(request),
    });
    return response;
  } catch (error) {
    console.error('Error getting withdraw instructions:', error);
    throw error;
  }
}

export async function getMintInstructions(request: EarnSharesRequestBody): Promise<InstructionResponse> {
  try {
    const response = await makeRequest(`${LEND_BASE_URL}/earn/mint-instructions`, {
      method: 'POST',
      body: JSON.stringify(request),
    });
    return response;
  } catch (error) {
    console.error('Error getting mint instructions:', error);
    throw error;
  }
}

export async function getRedeemInstructions(request: EarnSharesRequestBody): Promise<InstructionResponse> {
  try {
    const response = await makeRequest(`${LEND_BASE_URL}/earn/redeem-instructions`, {
      method: 'POST',
      body: JSON.stringify(request),
    });
    return response;
  } catch (error) {
    console.error('Error getting redeem instructions:', error);
    throw error;
  }
}

export async function getEarnTokens(): Promise<TokenInfo[]> {
  try {
    const cacheKey = 'earn_tokens';
    
    // Try to get from cache first
    if (redisService.isReady()) {
      const cached = await redisService.getJson<TokenInfo[]>(cacheKey);
      if (cached) {
        console.log('Cache hit for earn tokens');
        return cached;
      }
    }

    const response = await makeRequest(`${LEND_BASE_URL}/earn/tokens`);
    
    // Cache the results for 5 minutes
    if (redisService.isReady()) {
      await redisService.setJson(cacheKey, response, 300);
      console.log('Cached earn tokens results');
    }

    return response;
  } catch (error) {
    console.error('Error fetching earn tokens:', error);
    throw error;
  }
}

export async function getEarnPositions(users: string): Promise<UserPosition[]> {
  try {
    const cacheKey = `earn_positions:${users}`;
    
    // Try to get from cache first
    if (redisService.isReady()) {
      const cached = await redisService.getJson<UserPosition[]>(cacheKey);
      if (cached) {
        console.log(`Cache hit for earn positions: ${users}`);
        return cached;
      }
    }

    const params = new URLSearchParams({
      users: users
    });

    const response = await makeRequest(`${LEND_BASE_URL}/earn/positions?${params}`);
    
    // Cache the results for 1 minute
    if (redisService.isReady()) {
      await redisService.setJson(cacheKey, response, 60);
      console.log(`Cached earn positions for: ${users}`);
    }

    return response;
  } catch (error) {
    console.error('Error fetching earn positions:', error);
    throw error;
  }
}

export async function getEarnEarnings(user: string, positions: string): Promise<UserEarningsResponse> {
  try {
    const cacheKey = `earn_earnings:${user}:${positions}`;
    
    // Try to get from cache first
    if (redisService.isReady()) {
      const cached = await redisService.getJson<UserEarningsResponse>(cacheKey);
      if (cached) {
        console.log(`Cache hit for earn earnings: ${user}`);
        return cached;
      }
    }

    const params = new URLSearchParams({
      user: user,
      positions: positions
    });

    const response = await makeRequest(`${LEND_BASE_URL}/earn/earnings?${params}`);
    
    // Cache the results for 1 minute
    if (redisService.isReady()) {
      await redisService.setJson(cacheKey, response, 60);
      console.log(`Cached earn earnings for: ${user}`);
    }

    return response;
  } catch (error) {
    console.error('Error fetching earn earnings:', error);
    throw error;
  }
}
