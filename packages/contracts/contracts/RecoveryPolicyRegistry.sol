// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title RecoveryPolicyRegistry
 * @dev On-chain commitment and policy verification for decentralized recovery workflows.
 */
contract RecoveryPolicyRegistry is Ownable {
    struct RecoveryPolicy {
        bytes32 policyHash;
        uint8 shardThreshold;
        uint8 totalShards;
        uint256 version;
        uint256 createdAt;
        bool isActive;
    }

    // Mapping from creator address to their RecoveryPolicy
    mapping(address => RecoveryPolicy) private _policies;
    // Mapping from creator address => history of policy hashes
    mapping(address => bytes32[]) private _policyHistory;

    event RecoveryPolicyRegistered(
        address indexed creatorAddress,
        bytes32 indexed policyHash,
        uint8 shardThreshold,
        uint8 totalShards,
        uint256 version,
        uint256 timestamp
    );

    event RecoveryPolicyUpdated(
        address indexed creatorAddress,
        bytes32 indexed newPolicyHash,
        uint256 newVersion,
        uint256 timestamp
    );

    event RecoveryTriggered(
        address indexed creatorAddress,
        bytes32 indexed policyHash,
        uint256 timestamp
    );

    constructor() Ownable(msg.sender) {}

    function setRecoveryPolicy(
        bytes32 policyHash,
        uint8 shardThreshold,
        uint8 totalShards
    ) external {
        require(policyHash != bytes32(0), "Invalid policy hash");
        require(shardThreshold > 0, "Threshold must be > 0");
        require(shardThreshold <= totalShards, "Threshold cannot exceed total shards");

        RecoveryPolicy storage policy = _policies[msg.sender];
        uint256 nextVersion = policy.version + 1;

        policy.policyHash = policyHash;
        policy.shardThreshold = shardThreshold;
        policy.totalShards = totalShards;
        policy.version = nextVersion;
        policy.createdAt = block.timestamp;
        policy.isActive = true;

        _policyHistory[msg.sender].push(policyHash);

        if (nextVersion == 1) {
            emit RecoveryPolicyRegistered(msg.sender, policyHash, shardThreshold, totalShards, 1, block.timestamp);
        } else {
            emit RecoveryPolicyUpdated(msg.sender, policyHash, nextVersion, block.timestamp);
        }
    }

    function recordRecoveryTriggered() external {
        RecoveryPolicy memory policy = _policies[msg.sender];
        require(policy.isActive, "No active policy found");
        emit RecoveryTriggered(msg.sender, policy.policyHash, block.timestamp);
    }

    function getPolicy(address creatorAddress) external view returns (RecoveryPolicy memory) {
        return _policies[creatorAddress];
    }
}

