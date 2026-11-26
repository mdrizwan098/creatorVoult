import { expect } from "chai";
import { ethers } from "hardhat";

describe("CreatorVault Smart Contracts Suite", function () {
  let identityRegistry: any;
  let contentRegistry: any;
  let recoveryRegistry: any;
  let governanceRegistry: any;
  let owner: any;
  let creator1: any;
  let creator2: any;

  beforeEach(async function () {
    [owner, creator1, creator2] = await ethers.getSigners();

    const IdentityFactory = await ethers.getContractFactory("CreatorIdentityRegistry");
    identityRegistry = await IdentityFactory.deploy();

    const ContentFactory = await ethers.getContractFactory("ContentProofRegistry");
    contentRegistry = await ContentFactory.deploy();

    const RecoveryFactory = await ethers.getContractFactory("RecoveryPolicyRegistry");
    recoveryRegistry = await RecoveryFactory.deploy();

    const GovernanceFactory = await ethers.getContractFactory("GovernanceRegistry");
    governanceRegistry = await GovernanceFactory.deploy();
  });

  describe("CreatorIdentityRegistry", function () {
    it("Should allow creator to register identity with commitment and DID", async function () {
      const creatorId = "creator_alice";
      const did = "did:creator:0x123abc456";
      const publicKey = "0x04abcdef12345678";
      const docUri = "ipfs://QmAliceDidDocument";

      await expect(
        identityRegistry.connect(creator1).registerIdentity(creatorId, did, publicKey, docUri)
      )
        .to.emit(identityRegistry, "IdentityRegistered")
        .withArgs(creator1.address, creatorId, did, publicKey, (val: any) => val > 0);

      const record = await identityRegistry.getIdentity(creator1.address);
      expect(record.creatorId).to.equal(creatorId);
      expect(record.did).to.equal(did);
      expect(record.isVerified).to.be.true;
      expect(record.isRevoked).to.be.false;

      const isValid = await identityRegistry.isIdentityValid(creator1.address);
      expect(isValid).to.be.true;
    });

    it("Should reject duplicate creator ID registration", async function () {
      await identityRegistry.connect(creator1).registerIdentity(
        "unique_creator",
        "did:creator:1",
        "pk1",
        "ipfs://doc1"
      );

      await expect(
        identityRegistry.connect(creator2).registerIdentity(
          "unique_creator",
          "did:creator:2",
          "pk2",
          "ipfs://doc2"
        )
      ).to.be.revertedWith("Creator ID already taken");
    });

    it("Should allow identity revocation", async function () {
      await identityRegistry.connect(creator1).registerIdentity(
        "creator_to_revoke",
        "did:creator:revoke",
        "pk",
        "ipfs://doc"
      );

      await expect(identityRegistry.connect(creator1).revokeIdentity())
        .to.emit(identityRegistry, "IdentityRevoked");

      const isValid = await identityRegistry.isIdentityValid(creator1.address);
      expect(isValid).to.be.false;
    });
  });

  describe("ContentProofRegistry", function () {
    it("Should register immutable content proof with manifest hash and checksum", async function () {
      const contentId = "cnt_12345";
      const manifestCid = "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco";
      const manifestHash = ethers.keccak256(ethers.toUtf8Bytes("ManifestContentPayload"));
      const encryptedChecksum = ethers.keccak256(ethers.toUtf8Bytes("EncryptedFileBytes"));

      await expect(
        contentRegistry.connect(creator1).registerProof(
          contentId,
          manifestCid,
          manifestHash,
          encryptedChecksum
        )
      )
        .to.emit(contentRegistry, "ContentProofRegistered")
        .withArgs(contentId, manifestHash, creator1.address, manifestCid, encryptedChecksum, (v: any) => v > 0);

      const proof = await contentRegistry.getProof(contentId);
      expect(proof.creatorAddress).to.equal(creator1.address);
      expect(proof.manifestHash).to.equal(manifestHash);

      const [isValid, verifiedId] = await contentRegistry.verifyContent(manifestHash, creator1.address);
      expect(isValid).to.be.true;
      expect(verifiedId).to.equal(contentId);
    });

    it("Should prevent non-creator from revoking proof", async function () {
      const contentId = "cnt_secure";
      const manifestHash = ethers.keccak256(ethers.toUtf8Bytes("ManifestSecure"));
      const checksum = ethers.keccak256(ethers.toUtf8Bytes("Check"));

      await contentRegistry.connect(creator1).registerProof(contentId, "QmTest", manifestHash, checksum);

      await expect(
        contentRegistry.connect(creator2).revokeProof(contentId)
      ).to.be.revertedWith("Only creator can revoke proof");
    });
  });

  describe("RecoveryPolicyRegistry", function () {
    it("Should register and version recovery policies", async function () {
      const policyHash = ethers.keccak256(ethers.toUtf8Bytes("SecretSharingPolicyV1"));
      
      await expect(
        recoveryRegistry.connect(creator1).setRecoveryPolicy(policyHash, 3, 5)
      )
        .to.emit(recoveryRegistry, "RecoveryPolicyRegistered")
        .withArgs(creator1.address, policyHash, 3, 5, 1, (v: any) => v > 0);

      const policy = await recoveryRegistry.getPolicy(creator1.address);
      expect(policy.shardThreshold).to.equal(3);
      expect(policy.totalShards).to.equal(5);
      expect(policy.version).to.equal(1);
    });
  });

  describe("GovernanceRegistry", function () {
    it("Should create proposals and record votes", async function () {
      const tx = await governanceRegistry.connect(creator1).createProposal(
        "Proposal 1: Add Arweave Pinning Provider",
        "QmProposalDetailsCid",
        3600 * 24
      );
      await tx.wait();

      await expect(governanceRegistry.connect(creator2).castVote(1, true))
        .to.emit(governanceRegistry, "VoteCast")
        .withArgs(1, creator2.address, true, 1);

      const proposal = await governanceRegistry.getProposal(1);
      expect(proposal.votesFor).to.equal(1);
      expect(proposal.votesAgainst).to.equal(0);
    });
  });
});

