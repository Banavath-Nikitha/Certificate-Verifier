const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("🎓 FULL CERTIFICATE SYSTEM – LOCAL DEPLOY TEST", function () {

  let supreme;
  let collegeRegistry;
  let boardAuthority;
  let storage;
  let issuer;
  let verification;

  let deployer, board, student, college;
  let degreeId; // ✅ GLOBAL DEGREE ID

  before(async function () {

    [deployer, board, student, college] = await ethers.getSigners();

    /* ------------------------------------------------------------ */
    /* 1️⃣ Deploy SupremeAuthority */
    /* ------------------------------------------------------------ */
    const Supreme = await ethers.getContractFactory("SupremeAuthority");
    supreme = await Supreme.deploy();
    await supreme.waitForDeployment();

    /* ------------------------------------------------------------ */
    /* 2️⃣ Deploy CollegeRegistry */
    /* ------------------------------------------------------------ */
    const CollegeRegistry = await ethers.getContractFactory("CollegeRegistry");
    collegeRegistry = await CollegeRegistry.deploy(
      await supreme.getAddress()
    );
    await collegeRegistry.waitForDeployment();

    /* ------------------------------------------------------------ */
    /* 3️⃣ Deploy BoardAuthority */
    /* ------------------------------------------------------------ */
    const BoardAuthority = await ethers.getContractFactory("BoardAuthority");
    boardAuthority = await BoardAuthority.deploy(
      await supreme.getAddress(),
      await collegeRegistry.getAddress()
    );
    await boardAuthority.waitForDeployment();

    /* ------------------------------------------------------------ */
    /* 4️⃣ Deploy CertificateStorage */
    /* ------------------------------------------------------------ */
    const Storage = await ethers.getContractFactory("CertificateStorage");
    storage = await Storage.deploy(
      await supreme.getAddress()
    );
    await storage.waitForDeployment();

    /* ------------------------------------------------------------ */
    /* 5️⃣ Deploy CertificateIssuer */
    /* ------------------------------------------------------------ */
    const Issuer = await ethers.getContractFactory("CertificateIssuer");
    issuer = await Issuer.deploy(
      await storage.getAddress(),
      await supreme.getAddress(),
      await collegeRegistry.getAddress(),
      await boardAuthority.getAddress()
    );
    await issuer.waitForDeployment();

    /* ------------------------------------------------------------ */
    /* 6️⃣ Deploy CertificateVerification */
    /* ------------------------------------------------------------ */
    const Verification = await ethers.getContractFactory("CertificateVerification");
    verification = await Verification.deploy(
      await storage.getAddress()
    );
    await verification.waitForDeployment();

    /* ------------------------------------------------------------ */
    /* 7️⃣ Configure System */
    /* ------------------------------------------------------------ */

    await storage.setIssuerContract(await issuer.getAddress());

    // ✅ Supreme approves board
    await supreme
      .connect(deployer)
      .approveBoard(board.address, "CBSE Board");

    // ✅ Register college under board
    await collegeRegistry
      .connect(board)
      .registerCollege(
        college.address,
        "Oxford College",
        "OXF001",
        "ipfs://college-metadata"
      );

    /* ------------------------------------------------------------ */
    /* 8️⃣ Degree Configuration */
    /* ------------------------------------------------------------ */

    // ✅ Register degree
    await supreme
      .connect(deployer)
      .registerDegree("BTECH-CSE-2024", 1);

    const degree = await supreme.getDegreeByNameAndLevel(
      "BTECH-CSE-2024",
      1
    );

    degreeId = degree.degreeId;

    // ✅ Approve board for degree
    await supreme
      .connect(deployer)
      .approveBoardForDegree(board.address, degreeId);

    // ✅ Board approves college
    await boardAuthority
      .connect(board)
      .approveCollege(college.address);

    // ✅ Board allows degree for that college
    await boardAuthority
      .connect(board)
      .allowCollegeDegree(
        college.address,
        degreeId
      );

    console.log("✅ Full System Deployed Locally");
  });

  /* ------------------------------------------------------------ */
  /* SIGNATURE GENERATION */
  /* ------------------------------------------------------------ */

  async function generateSignatures(degreeId, cid) {

    const nonce = await storage.boardNonce(board.address);
    const chainId = (await ethers.provider.getNetwork()).chainId;

    const encoded = ethers.AbiCoder.defaultAbiCoder().encode(
      [
        "uint256",
        "address",
        "address",
        "address",
        "address",
        "bytes32",
        "string",
        "uint256"
      ],
      [
        chainId,
        await issuer.getAddress(),
        board.address,
        student.address,
        college.address,
        degreeId,
        cid,
        nonce
      ]
    );

    const hash = ethers.keccak256(encoded);

    const boardSig = await board.signMessage(ethers.getBytes(hash));
    const collegeSig = await college.signMessage(ethers.getBytes(hash));

    return { boardSig, collegeSig };
  }

  /* ------------------------------------------------------------ */
  /* ISSUE CERTIFICATE TEST */
  /* ------------------------------------------------------------ */

  it("🎯 Issue Certificate Successfully", async function () {

    const cid = "QmLocalCIDTest";

    const { boardSig, collegeSig } =
      await generateSignatures(degreeId, cid);

    const tx = await issuer.connect(board).issueCertificate(
      student.address,
      college.address,
      degreeId,
      cid,
      boardSig,
      collegeSig
    );

    await tx.wait();

    expect(await storage.totalCertificates()).to.equal(1);

    console.log("🎉 Certificate Issued Successfully");
  });

  /* ------------------------------------------------------------ */
  /* REVOKE TEST */
  /* ------------------------------------------------------------ */

  it("🛑 Revoke Certificate", async function () {

    const certId = 1;

    await issuer.connect(board).revokeCertificate(certId);

    const cert = await storage.getCertificate(certId);

    expect(cert.revoked).to.equal(true);

    console.log("🛑 Certificate Revoked Successfully");
  });

});