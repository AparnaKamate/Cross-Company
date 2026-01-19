/*global QUnit*/

jQuery.sap.require("sap.ui.qunit.qunit-css");
jQuery.sap.require("sap.ui.thirdparty.qunit");
jQuery.sap.require("sap.ui.qunit.qunit-junit");
QUnit.config.autostart = false;

sap.ui.require([
	"sap/ui/test/Opa5",
	"com/crossbilling/ZCross_Company_Billing/test/integration/pages/Common",
	"sap/ui/test/opaQunit",
	"com/crossbilling/ZCross_Company_Billing/test/integration/pages/Worklist",
	"com/crossbilling/ZCross_Company_Billing/test/integration/pages/Object",
	"com/crossbilling/ZCross_Company_Billing/test/integration/pages/NotFound",
	"com/crossbilling/ZCross_Company_Billing/test/integration/pages/Browser",
	"com/crossbilling/ZCross_Company_Billing/test/integration/pages/App"
], function (Opa5, Common) {
	"use strict";
	Opa5.extendConfig({
		arrangements: new Common(),
		viewNamespace: "com.crossbilling.ZCross_Company_Billing.view."
	});

	sap.ui.require([
		"com/crossbilling/ZCross_Company_Billing/test/integration/WorklistJourney",
		"com/crossbilling/ZCross_Company_Billing/test/integration/ObjectJourney",
		"com/crossbilling/ZCross_Company_Billing/test/integration/NavigationJourney",
		"com/crossbilling/ZCross_Company_Billing/test/integration/NotFoundJourney",
		"com/crossbilling/ZCross_Company_Billing/test/integration/FLPIntegrationJourney"
	], function () {
		QUnit.start();
	});
});