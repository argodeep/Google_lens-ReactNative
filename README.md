# Google Lens - RN Text-Recognition with AWS Rekognition
This project shows how to use text recognition feature in a react native app similar like google lens 

[![Watch the video](https://img.youtube.com/vi/fqwuPihkIi4/maxresdefault.jpg)](https://youtu.be/fqwuPihkIi4)

## Setup

Add your AWS credentials to `config.js` in the root folder. Do not commit them.

## Access

Create an `IAM` user that is allowed only the `rekognition:DetectText` action, then copy its access key ID and secret access key.

Keys bundled in an app can be extracted by anyone who has it, so use this setup for local testing only. Before distributing the app, call Rekognition from a backend or use temporary credentials from Amazon Cognito.

## Install Steps

Requires Node 22.13 or newer.

1. `yarn install`
2. `yarn start`

## Note

The `android` and `ios` folders are generated, not committed. `yarn android` and `yarn ios` create them and build the app, which needs `Android Studio` or `Xcode`.
