const { withProjectBuildGradle } = require("expo/config-plugins");

// The older Ninja bundled with CMake 3.22 fails on long Windows object paths.
const windowsCmake = `
if (System.getProperty('os.name').startsWith('Windows')) {
  subprojects { module ->
    ['com.android.application', 'com.android.library'].each { pluginId ->
      module.plugins.withId(pluginId) {
        module.androidComponents.finalizeDsl { android ->
          if (pluginId == 'com.android.application' || android.externalNativeBuild.cmake.path != null) {
            android.externalNativeBuild.cmake.version = '3.31.1'
          }
        }
      }
    }
  }
}
`;

module.exports = (config) =>
  withProjectBuildGradle(config, (project) => {
    if (!project.modResults.contents.includes(windowsCmake.trim())) {
      // The React Native root plugin can finalize the app during configuration.
      project.modResults.contents = windowsCmake + project.modResults.contents;
    }
    return project;
  });
