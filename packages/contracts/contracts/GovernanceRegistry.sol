// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title GovernanceRegistry
 * @dev On-chain recording of protocol parameters, proposals and community votes.
 */
contract GovernanceRegistry is Ownable {
    enum ProposalStatus { Active, Passed, Rejected, Executed }

    struct Proposal {
        uint256 id;
        address proposer;
        string title;
        string descriptionCid;
        uint256 votesFor;
        uint256 votesAgainst;
        uint256 votingDeadline;
        ProposalStatus status;
        bool executed;
    }

    uint256 public proposalCount;
    mapping(uint256 => Proposal) public proposals;
    mapping(uint256 => mapping(address => bool)) public hasVoted;

    event ProposalCreated(
        uint256 indexed id,
        address indexed proposer,
        string title,
        string descriptionCid,
        uint256 votingDeadline
    );

    event VoteCast(
        uint256 indexed proposalId,
        address indexed voter,
        bool support,
        uint256 weight
    );

    event ProposalExecuted(uint256 indexed proposalId);

    constructor() Ownable(msg.sender) {}

    function createProposal(
        string calldata title,
        string calldata descriptionCid,
        uint256 votingDuration
    ) external returns (uint256) {
        require(bytes(title).length > 0, "Title required");
        require(votingDuration >= 1 hours, "Duration must be at least 1 hour");

        proposalCount++;
        uint256 deadline = block.timestamp + votingDuration;

        proposals[proposalCount] = Proposal({
            id: proposalCount,
            proposer: msg.sender,
            title: title,
            descriptionCid: descriptionCid,
            votesFor: 0,
            votesAgainst: 0,
            votingDeadline: deadline,
            status: ProposalStatus.Active,
            executed: false
        });

        emit ProposalCreated(proposalCount, msg.sender, title, descriptionCid, deadline);
        return proposalCount;
    }

    function castVote(uint256 proposalId, bool support) external {
        Proposal storage p = proposals[proposalId];
        require(p.id > 0, "Proposal does not exist");
        require(block.timestamp <= p.votingDeadline, "Voting deadline passed");
        require(!hasVoted[proposalId][msg.sender], "Already voted on this proposal");

        hasVoted[proposalId][msg.sender] = true;

        if (support) {
            p.votesFor += 1;
        } else {
            p.votesAgainst += 1;
        }

        emit VoteCast(proposalId, msg.sender, support, 1);
    }

    function getProposal(uint256 proposalId) external view returns (Proposal memory) {
        require(proposals[proposalId].id > 0, "Proposal not found");
        return proposals[proposalId];
    }
}

