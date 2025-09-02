import React, { useEffect, useState } from "react";
import {
  DynamicContextProvider,
  DynamicWidget,
  useDynamicContext,
} from "@dynamic-labs/sdk-react";
import { SolanaExtension } from "@dynamic-labs/solana-extension";
import * as solanaWeb3 from "@solana/web3.js";

function WalletTokens() {
  const { primaryWallet } = useDynamicContext();
  const [tokens, setTokens] = useState([]);
  const [loading, setLoading] = useState(false);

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
            programId: solanaWeb3.TOKEN_PROGRAM_ID,
          });

        const tokenList = accounts.value.map(({ account }) => {
          const info = account.data.parsed.info;
          return {
            mint: info.mint,
            amount: info.tokenAmount.uiAmount,
          };
        });

        setTokens(tokenList);
      } catch (err) {
        console.error("Error fetching tokens:", err);
      }
      setLoading(false);
    }

    fetchTokens();
  }, [primaryWallet]);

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
          className="flex justify-between border-b border-gray-700 py-2"
        >
          <span className="text-white">{t.mint}</span>
          <span className="text-green-400">{t.amount}</span>
        </div>
      ))}
    </div>
  );
}

export default function App() {
  return (
    <DynamicContextProvider
      settings={{
        environmentId: "f4055b4f-1693-43fb-8af7-5461eab97e16", // <-- replace with your ID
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
