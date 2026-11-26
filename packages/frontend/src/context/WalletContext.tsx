import React, { createContext, useContext, useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { api } from '../lib/api';
import { useAuth } from './AuthContext';

interface WalletContextType {
  address: string | null;
  chainId: number | null;
  isConnected: boolean;
  isConnecting: boolean;
  connectWallet: () => Promise<void>;
  disconnectWallet: () => void;
  signChallengeAndLogin: () => Promise<void>;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [address, setAddress] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const { setSession } = useAuth();

  useEffect(() => {
    if (typeof window !== 'undefined' && (window as any).ethereum) {
      const ethereum = (window as any).ethereum;
      ethereum.request({ method: 'eth_accounts' }).then((accounts: string[]) => {
        if (accounts.length > 0) {
          setAddress(accounts[0]);
        }
      });
      ethereum.request({ method: 'eth_chainId' }).then((id: string) => {
        setChainId(parseInt(id, 16));
      });

      const handleAccountsChanged = (accounts: string[]) => {
        setAddress(accounts.length > 0 ? accounts[0] : null);
      };
      const handleChainChanged = (id: string) => {
        setChainId(parseInt(id, 16));
      };

      ethereum.on('accountsChanged', handleAccountsChanged);
      ethereum.on('chainChanged', handleChainChanged);

      return () => {
        ethereum.removeListener('accountsChanged', handleAccountsChanged);
        ethereum.removeListener('chainChanged', handleChainChanged);
      };
    }
  }, []);

  const connectWallet = async () => {
    if (typeof window === 'undefined' || !(window as any).ethereum) {
      throw new Error('MetaMask or EVM compatible wallet not found in browser');
    }
    setIsConnecting(true);
    try {
      const provider = new ethers.BrowserProvider((window as any).ethereum);
      const accounts = await provider.send('eth_requestAccounts', []);
      const network = await provider.getNetwork();
      setAddress(accounts[0]);
      setChainId(Number(network.chainId));
    } finally {
      setIsConnecting(false);
    }
  };

  const signChallengeAndLogin = async () => {
    if (typeof window === 'undefined' || !(window as any).ethereum) {
      throw new Error('Web3 wallet required for cryptographic authentication');
    }
    setIsConnecting(true);
    try {
      const provider = new ethers.BrowserProvider((window as any).ethereum);
      const signer = await provider.getSigner();
      const userAddr = await signer.getAddress();
      const network = await provider.getNetwork();

      // 1. Request SIWE challenge from backend
      const chalRes = await api.post('/auth/wallet/challenge', {
        address: userAddr,
        chainId: Number(network.chainId)
      });
      const { message } = chalRes.data;

      // 2. Sign message in wallet
      const signature = await signer.signMessage(message);

      // 3. Verify signature and get JWT session
      const verifyRes = await api.post('/auth/wallet/verify', {
        address: userAddr,
        signature,
        message
      });

      const { token, user } = verifyRes.data;
      setSession(token, user);
      setAddress(userAddr);
      setChainId(Number(network.chainId));
    } finally {
      setIsConnecting(false);
    }
  };

  const disconnectWallet = () => {
    setAddress(null);
    setChainId(null);
  };

  return (
    <WalletContext.Provider
      value={{
        address,
        chainId,
        isConnected: Boolean(address),
        isConnecting,
        connectWallet,
        disconnectWallet,
        signChallengeAndLogin
      }}
    >
      {children}
    </WalletContext.Provider>
  );
};

export const useWallet = () => {
  const context = useContext(WalletContext);
  if (!context) throw new Error('useWallet must be used within a WalletProvider');
  return context;
};

