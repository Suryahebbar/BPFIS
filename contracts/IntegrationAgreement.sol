// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

contract IntegrationAgreement {
    address public owner;

    struct Agreement {
        address[] parties;
        string metadataURI; // could be IPFS or https
        uint256 createdAt;
    }

    Agreement[] public agreements;

    event AgreementCreated(uint256 indexed id, address indexed creator, address[] parties, string metadataURI);

    constructor() {
        owner = msg.sender;
    }

    function createAgreement(address[] memory parties, string memory metadataURI) external returns (uint256 id) {
        Agreement memory ag = Agreement({ parties: parties, metadataURI: metadataURI, createdAt: block.timestamp });
        agreements.push(ag);
        id = agreements.length - 1;
        emit AgreementCreated(id, msg.sender, parties, metadataURI);
    }

    function getAgreement(uint256 id) external view returns (address[] memory, string memory, uint256) {
        Agreement storage ag = agreements[id];
        return (ag.parties, ag.metadataURI, ag.createdAt);
    }
}
