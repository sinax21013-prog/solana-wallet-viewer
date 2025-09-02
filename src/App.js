import React, { useEffect, useState } from "react";
import {
  DynamicContextProvider,
  DynamicWidget,
  useDynamicContext,
} from "@dynamic-labs/sdk-react-core";
import { SolanaExtension } from "@dynamic-labs/solana-extension";
import * as solanaWeb3 from "@solana/web3.js";
import { TOKEN_PROGRAM_ID } from "@solana/spl-token";

function WalletTokens() {
  const { primaryWallet } = useDynamicContext();
  const [tokens, setTokens] = useState([]);
  const [loading, setLoading] = useState(false);
  const [tokenMap, setTokenMap] = useState(new Map());

  // 🔥 Fetch Solana token list once
  useEffect(() => {
    async function fetchTokenList() {
      try {
        const res = await fetch(
          "https://raw.githubusercontent.com/solana-labs/token-list/main/src/tokens/solana.tokenlist.json"
        );
        const data = await res.json();
        const map = new Map();
        data.tokens.forEach((t) => map.set(t.address, t));
        setTokenMap(map);
      } catch (err) {
        console.error("Error fetching token list:", err);
      }
    }
    fetchTokenList();
  }, []);

  useEffect(() => {
    async function fetchTokens() {
      if (!primaryWallet || primaryWallet.chain !== "SOL") return;

      setLoading(true);
      try {
        const pubKey = new solanaWeb3.PublicKey(primaryWallet.address);
        const connection = new solanaWeb3.Connection(
          "https://api.mainnet-beta.solana.com"
        );

        const accounts =
          await connection.getParsedTokenAccountsByOwner(pubKey, {
            programId: TOKEN_PROGRAM_ID,
          });

        const tokenList = accounts.value.map(({ account }) => {
          const info = account.data.parsed.info;
          const mint = info.mint;
          const tokenMeta = tokenMap.get(mint);

          return {
            mint,
            amount: info.tokenAmount.uiAmount,
            decimals: info.tokenAmount.decimals,
            symbol: tokenMeta?.symbol || "Unknown",
            name: tokenMeta?.name || "Unknown Token",
            logo: tokenMeta?.logoURI || null,
          };
        });

        setTokens(tokenList);
      } catch (err) {
        console.error("Error fetching tokens:", err);
      }
      setLoading(false);
    }

    if (tokenMap.size > 0) fetchTokens();
  }, [primaryWallet, tokenMap]);

  if (!primaryWallet) return null;

  return (
    <div className="mt-6 w-full max-w-lg bg-gray-900 p-4 rounded-xl">
      <h2 className="text-lg font-bold mb-2 text-white">
        Tokens for {primaryWallet.address.slice(0, 8)}...
      </h2>
      {loading && <p className="text-gray-400">Loading...</p>}
      {!loading && tokens.length === 0 && (
        <p className="text-gray-400">No tokens found.</p>
      )}
      {tokens.map((t, i) => (
        <div
          key={i}
          className="flex items-center justify-between border-b border-gray-700 py-2"
        >
          <div className="flex items-center space-x-3">
            {t.logo ? (
              <img
                src={t.logo}
                alt={t.symbol}
                className="w-6 h-6 rounded-full"
              />
            ) : (
              <div className="w-6 h-6 rounded-full bg-gray-600" />
            )}
            <span className="text-white font-medium">
              {t.symbol} <span className="text-gray-400 text-sm">({t.name})</span>
            </span>
          </div>
          <span className="text-green-400">
            {t.amount?.toLocaleString(undefined, { maximumFractionDigits: 4 })}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function App() {
  return (
    <DynamicContextProvider
      settings={{
        environmentId: "f4055b4f-1693-43fb-8af7-5461eab97e16", // 🔑 replace with your real Dynamic env ID
        walletConnectors: [SolanaExtension()],
      }}
    >
      <div className="flex flex-col items-center justify-start min-h-screen bg-[#0a0f1c] p-6">
        <h1 className="text-2xl font-bold text-white mt-6">
          Solana Wallet Tokens
        </h1>
        <div className="mt-4">
          <DynamicWidget />
        </div>
        <WalletTokens />
      </div>
    </DynamicContextProvider>
  );
}
