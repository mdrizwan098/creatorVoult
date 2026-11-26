import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

async function main() {
  console.log("Deploying CreatorVault contracts...");

  const [deployer] = await ethers.getSigners();
  console.log("Deploying with account:", deployer.address);

  // 1. CreatorIdentityRegistry
  const IdentityRegistry = await ethers.getContractFactory("CreatorIdentityRegistry");
  const identityRegistry = await IdentityRegistry.deploy();
  await identityRegistry.waitForDeployment();
  const identityAddress = await identityRegistry.getAddress();
  console.log("CreatorIdentityRegistry deployed to:", identityAddress);

  // 2. ContentProofRegistry
  const ContentRegistry = await ethers.getContractFactory("ContentProofRegistry");
  const contentRegistry = await ContentRegistry.deploy();
  await contentRegistry.waitForDeployment();
  const contentAddress = await contentRegistry.getAddress();
  console.log("ContentProofRegistry deployed to:", contentAddress);

  // 3. RecoveryPolicyRegistry
  const RecoveryRegistry = await ethers.getContractFactory("RecoveryPolicyRegistry");
  const recoveryRegistry = await RecoveryRegistry.deploy();
  await recoveryRegistry.waitForDeployment();
  const recoveryAddress = await recoveryRegistry.getAddress();
  console.log("RecoveryPolicyRegistry deployed to:", recoveryAddress);

  // 4. GovernanceRegistry
  const Governance = await ethers.getContractFactory("GovernanceRegistry");
  const governance = await Governance.deploy();
  await governance.waitForDeployment();
  const governanceAddress = await governance.getAddress();
  console.log("GovernanceRegistry deployed to:", governanceAddress);

  const deploymentData = {
    network: (await ethers.provider.getNetwork()).name,
    chainId: Number((await ethers.provider.getNetwork()).chainId),
    contracts: {
      CreatorIdentityRegistry: identityAddress,
      ContentProofRegistry: contentAddress,
      RecoveryPolicyRegistry: recoveryAddress,
      GovernanceRegistry: governanceAddress,
    },
    deployedAt: new Date().toISOString(),
    deployer: deployer.address
  };

  const outputPath = path.join(__dirname, "../deployment-addresses.json");
  fs.writeFileSync(outputPath, JSON.stringify(deploymentData, null, 2));
  console.log("Saved deployment configuration to:", outputPath);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

