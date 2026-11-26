// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title CreatorIdentityRegistry
 * @dev Manages decentralized creator identity commitments and public keys on-chain.
 */
contract CreatorIdentityRegistry is Ownable {
    struct IdentityRecord {
        string creatorId;
        string did;
        string publicKey;
        string documentUri;
        uint256 registeredAt;
        uint256 updatedAt;
        bool isVerified;
        bool isRevoked;
    }

    // Mapping from creator wallet address to IdentityRecord
    mapping(address => IdentityRecord) private _identities;
    // Mapping from creatorId to address
    mapping(string => address) private _creatorIdToAddress;

    event IdentityRegistered(
        address indexed creatorAddress,
        string indexed creatorId,
        string did,
        string publicKey,
        uint256 timestamp
    );

    event IdentityUpdated(
        address indexed creatorAddress,
        string indexed creatorId,
        string publicKey,
        string documentUri,
        uint256 timestamp
    );

    event IdentityRevoked(
        address indexed creatorAddress,
        string indexed creatorId,
        uint256 timestamp
    );

    event IdentityVerified(
        address indexed creatorAddress,
        string indexed creatorId,
        uint256 timestamp
    );

    constructor() Ownable(msg.sender) {}

    /**
     * @notice Register a new creator identity
     */
    function registerIdentity(
        string calldata creatorId,
        string calldata did,
        string calldata publicKey,
        string calldata documentUri
    ) external {
        require(bytes(creatorId).length > 0, "Creator ID required");
        require(bytes(did).length > 0, "DID required");
        require(bytes(publicKey).length > 0, "Public key required");
        require(_identities[msg.sender].registeredAt == 0, "Identity already registered for address");
        require(_creatorIdToAddress[creatorId] == address(0), "Creator ID already taken");

        _identities[msg.sender] = IdentityRecord({
            creatorId: creatorId,
            did: did,
            publicKey: publicKey,
            documentUri: documentUri,
            registeredAt: block.timestamp,
            updatedAt: block.timestamp,
            isVerified: true, // Self-attested with wallet cryptographic proof
            isRevoked: false
        });

        _creatorIdToAddress[creatorId] = msg.sender;

        emit IdentityRegistered(msg.sender, creatorId, did, publicKey, block.timestamp);
    }

    /**
     * @notice Update identity public key or document URI
     */
    function updateIdentity(
        string calldata publicKey,
        string calldata documentUri
    ) external {
        IdentityRecord storage record = _identities[msg.sender];
        require(record.registeredAt > 0, "Identity does not exist");
        require(!record.isRevoked, "Identity is revoked");

        record.publicKey = publicKey;
        record.documentUri = documentUri;
        record.updatedAt = block.timestamp;

        emit IdentityUpdated(msg.sender, record.creatorId, publicKey, documentUri, block.timestamp);
    }

    /**
     * @notice Revoke identity
     */
    function revokeIdentity() external {
        IdentityRecord storage record = _identities[msg.sender];
        require(record.registeredAt > 0, "Identity does not exist");
        require(!record.isRevoked, "Identity already revoked");

        record.isRevoked = true;
        record.updatedAt = block.timestamp;

        emit IdentityRevoked(msg.sender, record.creatorId, block.timestamp);
    }

    /**
     * @notice Retrieve identity by creator address
     */
    function getIdentity(address creatorAddress) external view returns (IdentityRecord memory) {
        return _identities[creatorAddress];
    }

    /**
     * @notice Retrieve identity by creatorId
     */
    function getIdentityByCreatorId(string calldata creatorId) external view returns (IdentityRecord memory) {
        address creatorAddress = _creatorIdToAddress[creatorId];
        require(creatorAddress != address(0), "Creator ID not found");
        return _identities[creatorAddress];
    }

    /**
     * @notice Verify if an address possesses an active identity
     */
    function isIdentityValid(address creatorAddress) external view returns (bool) {
        IdentityRecord memory record = _identities[creatorAddress];
        return record.registeredAt > 0 && !record.isRevoked;
    }
}

