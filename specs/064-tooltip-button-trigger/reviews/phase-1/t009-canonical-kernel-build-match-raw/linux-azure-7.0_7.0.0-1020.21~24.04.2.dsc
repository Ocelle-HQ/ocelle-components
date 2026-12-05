-----BEGIN PGP SIGNED MESSAGE-----
Hash: SHA512

Format: 1.0
Source: linux-azure-7.0
Binary: linux-azure-7.0-headers-7.0.0-1020, linux-azure-7.0-tools-7.0.0-1020, linux-azure-7.0-cloud-tools-7.0.0-1020, linux-image-unsigned-7.0.0-1020-azure, linux-image-unsigned-7.0.0-1020-azure-dbgsym, linux-modules-7.0.0-1020-azure, linux-headers-7.0.0-1020-azure, linux-lib-rust-7.0.0-1020-azure, linux-tools-7.0.0-1020-azure, linux-cloud-tools-7.0.0-1020-azure, linux-udebs-azure, linux-buildinfo-7.0.0-1020-azure, linux-modules-iwlwifi-7.0.0-1020-azure, linux-image-unsigned-7.0.0-1020-azure-64k, linux-image-unsigned-7.0.0-1020-azure-64k-dbgsym, linux-modules-7.0.0-1020-azure-64k, linux-headers-7.0.0-1020-azure-64k, linux-lib-rust-7.0.0-1020-azure-64k, linux-tools-7.0.0-1020-azure-64k, linux-cloud-tools-7.0.0-1020-azure-64k, linux-udebs-azure-64k, linux-buildinfo-7.0.0-1020-azure-64k, linux-modules-iwlwifi-7.0.0-1020-azure-64k
Architecture: all amd64 arm64
Version: 7.0.0-1020.21~24.04.2
Maintainer: Ubuntu Kernel Team <kernel-team@lists.ubuntu.com>
Standards-Version: 3.9.4.0
Vcs-Git: git://git.launchpad.net/~canonical-kernel/ubuntu/+source/linux-azure/+git/noble -b azure-7.0-next
Build-Depends: gcc-13, gcc-13-aarch64-linux-gnu [arm64] <cross>, gcc-13-arm-linux-gnueabihf [armhf] <cross>, gcc-13-powerpc64le-linux-gnu [ppc64el] <cross>, gcc-13-riscv64-linux-gnu [riscv64] <cross>, gcc-13-s390x-linux-gnu [s390x] <cross>, gcc-13-x86-64-linux-gnu [amd64] <cross>, debhelper-compat (= 10), autoconf <!stage1>, automake <!stage1>, bc <!stage1>, bindgen-0.65 [amd64 arm64 armhf ppc64el riscv64 s390x], bison <!stage1>, clang-19 [amd64 arm64 armhf ppc64el riscv64 s390x], cpio, curl <!stage1>, default-jdk-headless <!stage1>, dkms <!stage1>, flex <!stage1>, gawk <!stage1>, java-common <!stage1>, kmod <!stage1>, libaudit-dev <!stage1>, libbpf-dev <!stage1>, libcap-dev <!stage1>, libdebuginfod-dev [amd64 arm64 armhf ppc64el s390x riscv64] <!stage1>, libdw-dev <!stage1>, libelf-dev <!stage1>, libiberty-dev <!stage1>, liblzma-dev <!stage1>, libnewt-dev <!stage1>, libnl-3-dev, libnl-genl-3-dev, libnuma-dev [amd64 arm64 ppc64el s390x] <!stage1>, libpci-dev <!stage1>, libssl-dev <!stage1>, libstdc++-13-dev, libtool <!stage1>, libtraceevent-dev [amd64 arm64 armhf ppc64el s390x riscv64] <!stage1>, libtracefs-dev [amd64 arm64 armhf ppc64el s390x riscv64] <!stage1>, libudev-dev <!stage1>, libunwind8-dev [amd64 arm64 armhf ppc64el] <!stage1>, llvm-19-dev, makedumpfile [amd64] <!stage1>, openssl <!stage1>, pahole [amd64 arm64 armhf ppc64el s390x riscv64] | dwarves (>= 1.21) [amd64 arm64 armhf ppc64el s390x riscv64] <!stage1>, pkg-config <!stage1>, python3 <!stage1>, python3-dev <!stage1>, python3-setuptools, rsync [!i386] <!stage1>, rust-1.91-src [amd64 arm64 armhf ppc64el riscv64 s390x], rustc-1.91 (>= 1.82) [amd64 arm64 armhf ppc64el riscv64 s390x], rustfmt-1.91 [amd64 arm64 armhf ppc64el riscv64 s390x], uuid-dev <!stage1>, zstd <!stage1>
Build-Depends-Indep: asciidoc <!stage1>, bzip2 <!stage1>, python3-docutils <!stage1>, sharutils <!stage1>, xmlto <!stage1>
Package-List:
 linux-azure-7.0-cloud-tools-7.0.0-1020 deb devel optional arch=amd64,arm64 profile=!stage1
 linux-azure-7.0-headers-7.0.0-1020 deb devel optional arch=all profile=!stage1
 linux-azure-7.0-tools-7.0.0-1020 deb devel optional arch=amd64,arm64 profile=!stage1
 linux-buildinfo-7.0.0-1020-azure deb kernel optional arch=amd64,arm64 profile=!stage1
 linux-buildinfo-7.0.0-1020-azure-64k deb kernel optional arch=arm64 profile=!stage1
 linux-cloud-tools-7.0.0-1020-azure deb devel optional arch=amd64,arm64 profile=!stage1
 linux-cloud-tools-7.0.0-1020-azure-64k deb devel optional arch=arm64 profile=!stage1
 linux-headers-7.0.0-1020-azure deb devel optional arch=amd64,arm64 profile=!stage1
 linux-headers-7.0.0-1020-azure-64k deb devel optional arch=arm64 profile=!stage1
 linux-image-unsigned-7.0.0-1020-azure deb kernel optional arch=amd64,arm64 profile=!stage1
 linux-image-unsigned-7.0.0-1020-azure-64k deb kernel optional arch=arm64 profile=!stage1
 linux-image-unsigned-7.0.0-1020-azure-64k-dbgsym deb devel optional arch=arm64 profile=!stage1
 linux-image-unsigned-7.0.0-1020-azure-dbgsym deb devel optional arch=amd64,arm64 profile=!stage1
 linux-lib-rust-7.0.0-1020-azure deb devel optional arch=amd64 profile=!stage1
 linux-lib-rust-7.0.0-1020-azure-64k deb devel optional arch=amd64 profile=!stage1
 linux-modules-7.0.0-1020-azure deb kernel optional arch=amd64,arm64 profile=!stage1
 linux-modules-7.0.0-1020-azure-64k deb kernel optional arch=arm64 profile=!stage1
 linux-modules-iwlwifi-7.0.0-1020-azure deb kernel optional arch=amd64,arm64 profile=!stage1
 linux-modules-iwlwifi-7.0.0-1020-azure-64k deb kernel optional arch=arm64 profile=!stage1
 linux-tools-7.0.0-1020-azure deb devel optional arch=amd64,arm64 profile=!stage1
 linux-tools-7.0.0-1020-azure-64k deb devel optional arch=arm64 profile=!stage1
 linux-udebs-azure udeb debian-installer optional arch=amd64,arm64 profile=!stage1+!noudeb+!cross+!autopkgtest
 linux-udebs-azure-64k udeb debian-installer optional arch=arm64 profile=!stage1+!noudeb+!cross+!autopkgtest
Checksums-Sha1:
 84ccdabedcb5eb28af56989b6070cfa864a325a9 254937830 linux-azure-7.0_7.0.0.orig.tar.gz
 03aff656eb9a2978c5fb5fdbb65a74b42eb653c1 7197424 linux-azure-7.0_7.0.0-1020.21~24.04.2.diff.gz
Checksums-Sha256:
 c6343795c8c7e4feff55f5b309365c8e0eaf49cd6abcb412e32315313f149536 254937830 linux-azure-7.0_7.0.0.orig.tar.gz
 a0723ba1316febfb7c36a56ed2407673426a7d8563913150541748f81e5044ae 7197424 linux-azure-7.0_7.0.0-1020.21~24.04.2.diff.gz
Files:
 415e5d4ee110d9415c2901751e6f9c9d 254937830 linux-azure-7.0_7.0.0.orig.tar.gz
 abb636fb8f5ce45844c4e1cc045249bb 7197424 linux-azure-7.0_7.0.0-1020.21~24.04.2.diff.gz
Ubuntu-Compatible-Signing: ubuntu/4 pro/3 livepatch:2025 kmod:2025

-----BEGIN PGP SIGNATURE-----

iQJNBAEBCgA3FiEEoE7GL91LYc4EaZoX2xRBVOkW4+EFAmryUQ0ZHGpvaG4uY2Fi
YWpAY2Fub25pY2FsLmNvbQAKCRDbFEFU6Rbj4VVCEAC1kdr7Ikm82K0WXeMdqAhh
sTn8Mj7KrYdEw56o8WytGdj8tjLolk/EgVtWfcaHxmcxn5G+Y3BTc1p0AHcZEj2R
xDl6qvzxX5TMWAT16FrY/8o3fFEDS2rQiNKTdXRFOb+Hw7dkYzRP5b6NjzRNNBjM
p0858vQQBhScr64cNlOrGjULnO4Y5/dl4TPNitnWH1xalaaVkjNC+1+2wWdmiZNN
ag3HPhQFJfsmAp1hNOUxr6UdNciFAvZmZWdpeYR5s31EGJTOevUx7C7ogJeINgXb
Zncp//b2nuxifc9y5NFVm8w1SWFniLjn2pItY+mQB7Svl3GHT6FQdU8KIFmFg2QH
QH94E1Be0vhg7/wR2D6T+MSeo3+nzMtWC+BeqhMq1BBiDtUmCei9N5xIKP+NP3S9
pk29psBEaWRWo6xX4ghTKQC1TKgpq3RIn338E9jf1RBK3Gq5XRDdmN4T8NwEFK/e
HJ9bOfSQ+njHthI68R83xmATjJv138Tv7ynqP0TNK6VFnNHZHmtZDMF6f72LsVf1
kaqawtAjBcsnTgMo+MuAQrH5fMiGqCfyKohpwqi1mdUkN3e7FjsDhB1znW1GenRr
CMZ+RKNiTBIKnmV55E/a4jnUr2U0+zdB/fFZVlXvPL2PU6aPQo2nVOKhKp9FByPG
GKcaHZvXMX3mFok5ObaL9Q==
=Wizn
-----END PGP SIGNATURE-----
