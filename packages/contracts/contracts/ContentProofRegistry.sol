// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title ContentProofRegistry
 * @dev Immutable on-chain registry for cryptographic content manifest commitments.
 */
contract ContentProofRegistry is Ownable {
    struct ContentProof {
        string contentId;
        string manifestCid;
        bytes32 manifestHash;
        bytes32 encryptedChecksum;
        address creatorAddress;
        uint256 registeredAt;
        bool isRevoked;
        string supersededByContentId;
    }

    // Mapping from contentId => ContentProof
    mapping(string => ContentProof) private _proofs;
    // Mapping from manifestHash => contentId
    mapping(bytes32 => string) private _manifestHashToContentId;
    // Mapping from creator address => list of contentIds
    mapping(address => string[]) private _creatorContentList;

    event ContentProofRegistered(
        string indexed contentId,
        bytes32 indexed manifestHash,
        address indexed creatorAddress,
        string manifestCid,
        bytes32 encryptedChecksum,
        uint256 timestamp
    );

    event ContentProofRevoked(
        string indexed contentId,
        address indexed creatorAddress,
        uint256 timestamp
    );

    event ContentProofSuperseded(
        string indexed originalContentId,
        string indexed newContentId,
        address indexed creatorAddress,
        uint256 timestamp
    );

    constructor() Ownable(msg.sender) {}

    /**
     * @notice Register a cryptographically verified content manifest proof
     */
    function registerProof(
        string calldata contentId,
        string calldata manifestCid,
        bytes32 manifestHash,
        bytes32 encryptedChecksum
    ) external {
        require(bytes(contentId).length > 0, "Content ID required");
        require(bytes(manifestCid).length > 0, "Manifest CID required");
        require(manifestHash != bytes32(0), "Manifest hash required");
        require(_proofs[contentId].registeredAt == 0, "Proof already registered for content ID");
        require(bytes(_manifestHashToContentId[manifestHash]).length == 0, "Duplicate manifest hash registered");

        _proofs[contentId] = ContentProof({
            contentId: contentId,
            manifestCid: manifestCid,
            manifestHash: manifestHash,
            encryptedChecksum: encryptedChecksum,
            creatorAddress: msg.sender,
            registeredAt: block.timestamp,
            isRevoked: false,
            supersededByContentId: ""
        });

        _manifestHashToContentId[manifestHash] = contentId;
        _creatorContentList[msg.sender].push(contentId);

        emit ContentProofRegistered(
            contentId,
            manifestHash,
            msg.sender,
            manifestCid,
            encryptedChecksum,
            block.timestamp
        );
    }

    /**
     * @notice Revoke a content proof
     */
    function revokeProof(string calldata contentId) external {
        ContentProof storage proof = _proofs[contentId];
        require(proof.registeredAt > 0, "Proof does not exist");
        require(proof.creatorAddress == msg.sender, "Only creator can revoke proof");
        require(!proof.isRevoked, "Proof already revoked");

        proof.isRevoked = true;

        emit ContentProofRevoked(contentId, msg.sender, block.timestamp);
    }

    /**
     * @notice Supersede an existing proof with a new version
     */
    function supersedeProof(
        string calldata originalContentId,
        string calldata newContentId
    ) external {
        ContentProof storage origProof = _proofs[originalContentId];
        require(origProof.registeredAt > 0, "Original proof does not exist");
        require(origProof.creatorAddress == msg.sender, "Only creator can supersede proof");
        require(!origProof.isRevoked, "Original proof revoked");

        ContentProof memory newProof = _proofs[newContentId];
        require(newProof.registeredAt > 0, "New proof must be registered first");
        require(newProof.creatorAddress == msg.sender, "New proof owned by different creator");

        origProof.supersededByContentId = newContentId;

        emit ContentProofSuperseded(originalContentId, newContentId, msg.sender, block.timestamp);
    }

    /**
     * @notice Verify content manifest commitment
     */
    function verifyContent(
        bytes32 manifestHash,
        address claimedCreator
    ) external view returns (bool isValid, string memory contentId, uint256 registeredAt) {
        string memory cId = _manifestHashToContentId[manifestHash];
        if (bytes(cId).length == 0) {
            return (false, "", 0);
        }
        ContentProof memory proof = _proofs[cId];
        bool valid = (proof.creatorAddress == claimedCreator && !proof.isRevoked);
        return (valid, proof.contentId, proof.registeredAt);
    }

    /**
     * @notice Get proof details
     */
    function getProof(string calldata contentId) external view returns (ContentProof memory) {
        require(_proofs[contentId].registeredAt > 0, "Proof does not exist");
        return _proofs[contentId];
    }

    /**
     * @notice Get all content proofs for creator
     */
    function getCreatorProofs(address creatorAddress) external view returns (string[] memory) {
        return _creatorContentList[creatorAddress];
    }
}

