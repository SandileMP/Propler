const config = {
  default: {
    override: {
      wrapper: "aws-lambda-streaming",
      converter: "aws-apigw-v2",
    },
    install: {
      packages: ["sharp"],
      arch: "arm64" as const,
    },
  },
};

export default config;
