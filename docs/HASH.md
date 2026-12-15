# Source hash

The catalog, the CLI and the website use one definition.

1. Read the file list of a package with the RPC query `vm/qfile`, then read every file with `vm/qfile`.
2. Sort the files by name, comparing UTF-8 bytes.
3. For each file, append: name length, name, body length, body. Lengths are unsigned 64-bit big-endian integers. Names and
   bodies are the exact bytes returned by the node.
4. The hash is the SHA-256 of the result, written as 64 lowercase hex characters.

The chain adds an `[addpkg]` section with the creator and block height to `gnomod.toml`. The hash therefore exists only
after deployment, and the same template has a different hash on testnet and on mainnet. Each network has its own catalog.

## What a match means

The source **matches the source served by the RPC and the hash registered in the catalog**. It does not mean that the code
was audited or that it is safe. You trust the RPC node and the catalog admin.
