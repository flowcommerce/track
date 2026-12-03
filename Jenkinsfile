properties([pipelineTriggers([githubPush()])])

pipeline {
  options {
    disableConcurrentBuilds()
    buildDiscarder(logRotator(numToKeepStr: '10'))
    timeout(time: 40, unit: 'MINUTES')
  }
  
  agent {
    kubernetes {
      inheritFrom 'generic'

      containerTemplates([
        containerTemplate(name: 'nodejs', image: "479720515435.dkr.ecr.us-east-1.amazonaws.com/flowcommerce/node24_builder:latest", resourceRequestCpu: '1', resourceRequestMemory: '4Gi', command: 'cat', ttyEnabled: true, runAsUser: '1000'),
      ])
    }
  }
  
  environment {
    ORG      = 'flowcommerce'
    NPM_TOKEN = credentials('jenkins-npm-bypass-2fa-token')
  }

  stages {
    stage('Checkout') {
      steps {
        checkoutWithTags scm

        script {
          VERSION = new flowSemver().calculateSemver() //requires checkout
        }
      }
    }

    stage('Install & Build') {
      environment {
        NPM_TOKEN = credentials('jenkins-npm-bypass-2fa-token')
      }
      when { not { branch 'main' } }
      steps {
        container('nodejs') {
          script {
            sh(script: 'node --version')
            sh(script: 'npm --version')
            sh(script: 'echo "//registry.npmjs.org/:_authToken=\${NPM_TOKEN}" > .npmrc')
            sh(script: 'NODE_ENV=development npm ci')
          }
        }
      }
    }

    stage('Lint') {
      when { not { branch 'main' } }
      steps {
        container('nodejs') {
          script {
            sh(script: 'npm run lint')
          }
        }
      }
    }

    stage('Commit SemVer tag') {
      when { branch 'main' }
      steps {
        script {
          VERSION = new flowSemver().calculateSemver()
          new flowSemver().commitSemver(VERSION)
        }
      }
    }

    stage('Build new release') {
      environment {
        NPM_TOKEN = credentials('jenkins-npm-bypass-2fa-token')
        NODE_OPTIONS = '--openssl-legacy-provider'
      }
      when { branch 'main' }
      steps {
        container('nodejs') {
          withCredentials([
            usernamePassword(
              credentialsId: 'jenkins-x-github',
              usernameVariable: 'GIT_USERNAME',
              passwordVariable: 'GIT_PASSWORD'
            )
          ]) {
            script {
              semver = VERSION.printable()
              sh """
                node --version
                npm --version
                echo "//registry.npmjs.org/:_authToken=\${NPM_TOKEN}" > .npmrc
                NODE_ENV=development npm ci
                npm run build
                mv dist/js/main.css dist/css/main.css
                sed -i 's/APP_VERSION/$semver/g' dist/index.html
                aws s3 sync dist/css s3://track.flow.io/test/css/$semver
                aws s3 sync dist/js s3://track.flow.io/test/js/$semver
                aws s3 cp dist/index.html s3://track.flow.io/test
              """         
            }
          }
        }
      }
    }
  }
}
