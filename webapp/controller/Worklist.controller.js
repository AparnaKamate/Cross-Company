/*global location history */
sap.ui.define([
		"com/crossbilling/ZCross_Company_Billing/controller/BaseController",
		"sap/ui/model/json/JSONModel",
		"sap/ui/core/routing/History",
		"com/crossbilling/ZCross_Company_Billing/model/formatter",
		"sap/ui/model/Filter",
		"sap/ui/model/FilterOperator",
			"sap/m/UploadCollectionParameter",
	"sap/ui/core/BusyIndicator",
	"sap/m/MessageBox",
	"sap/m/MessageToast",
	"sap/ui/core/format/DateFormat",
		"sap/m/Input",
		    "sap/m/ColumnListItem",
		      "sap/m/Select",           
    "sap/ui/core/Item"

	], function (BaseController, JSONModel, History, formatter, Filter, FilterOperator, UploadCollectionParameter, BusyIndicator, MessageBox,
	MessageToast, DateFormat,Input,ColumnListItem,Select,Item) {
		"use strict";



	//global variable declarations 
	var clearingInProgress;
	var dpedit = 0;
	var delItemsFlag = 0;
	var oJSONModel;
	var oFileUploader;
	var bVal = 0;
	var resultModel;
	var calculatedTotal = 0; // Variable to store the calculated total
	var enteredUnplannedCost = 0; // Variable to store the entered unplanned delivery cost
	var selDept = [];
	var selPlant = [];
	var selCC = [];
	var selVend = [];
	var pModel, dModel, cModel, vModel, aModel;
	var odataModel, createModel, createreqModel;
	var xdataModel;
	var xModel;
	var poFlag = 0;
	var radio;
	var oAttachModel;
		return BaseController.extend("com.crossbilling.ZCross_Company_Billing.controller.Worklist", {

			formatter: formatter,

		
		_purchasingPlantDialog: null,
		_plantTable: null,

		/** IMPORTANT NOTE ***********************************************************************************
			poFlag values
			0 - Create Invoice With PO
			1 - Create Invoice Without PO
			3 - Chnage Invoice or credit note
			4 - Create and Change Down Payment
			5 - Create Credit note
		*/

		/////////////////////////////////////////////// WORKLIST VIEW FUNCTIONS ///////////////////////////////////////////////////////

		// init fuction called on initialization of view
		onInit: function() {
			
			
			
			/////////////////////this code added to sales details screen/////////////////////
			
		  // Initialize empty - no model binding needed
            this._table1Count = 0;
            this._table2Count = 0;
			
			
			///////////////////////////////////////////////////////////////////////////////////
			
			oAttachModel = new JSONModel([]);
			odataModel = this.getOwnerComponent().getModel();

			//PO MODEL CREATED FOR WORKLIST VIEW - table control
			var poModel = new sap.ui.model.json.JSONModel();
			this.getView().setModel(poModel, "poModel");
			var oModel = new sap.ui.model.json.JSONModel();
			this.getView().setModel(oModel, "resultModel1");

			xdataModel = this.getOwnerComponent().getModel();
			this.getView().setModel(oResultModel, "xresultModel");

			// Initialize resultModel to store selected plant data
			var oResultModel = new JSONModel({
				PLANTSet: ""
			});
			this.getView().setModel(oResultModel, "resultModel");
			var currentDate = new Date();
			var formattedDate = currentDate.toISOString().split('T')[0].replace(/-/g, '');
			oResultModel.setProperty("/currentDate", formattedDate);

			// Calling functions for filling models for filters
			this.onFillPlantModel();
			this.onFillVendorModel();
			this.onFillCCModel();
			this.onFillDeptModel();

			// Fetching current user for Auditor Validation
			var oUser = sap.ushell.Container.getService("UserInfo").getId();
			// MessageToast.show("user : " + oUser);
			if (oUser === "AUDITOR1") {
				this.byId("btnCreateScreen").setEnabled(false);
			} else {
				this.byId("btnCreateScreen").setEnabled(true);
			}
			this.el = "";
			poFlag = 0;
		},

		// filling the plant filter model
		onFillPlantModel: function() {
			pModel = new JSONModel();
			odataModel.read("/PLANTSet", {
				success: function(oData) {
					pModel.setProperty("/PLANTSet", oData.results);
				},
				error: function(oError) {
					sap.m.MessageToast.show("Error fetching line items");
				}
			});
		},

		// filling the company code filter model
		onFillCCModel: function() {
			cModel = new JSONModel();
			odataModel.read("/COMPANYCODESet", {
				success: function(oData) {
					cModel.setProperty("/COMPANYCODESet", oData.results);
				},
				error: function(oError) {
					sap.m.MessageToast.show("Error fetching line items");
				}
			});
		},

		// filling the vendor filter model
		onFillVendorModel: function() {
			vModel = new JSONModel();
			odataModel.read("/VENDORSet", {
				success: function(oData) {
					vModel.setProperty("/VENDORSet", oData.results);
				},
				error: function(oError) {
					sap.m.MessageToast.show("Error fetching line items");
				}
			});
		},

		// filling the department filter model
		onFillDeptModel: function() {
			dModel = new JSONModel();
			odataModel.read("/PURGROUPSet", {
				success: function(oData) {
					dModel.setProperty("/PURGROUPSet", oData.results);
				},
				error: function(oError) {
					sap.m.MessageToast.show("Error fetching line items");
				}
			});
		},

		// function for fetcheng dates selected from date filter
		getDates: function(oEvent) {
			this.from = oEvent.getParameter("from");
			this.to = oEvent.getParameter("to");
		},

		// function for removing all filters
		onResetFilters: function() {
			this.byId("ddatesel").setValue();
			this.byId("idDepartment").setValue();
			this.byId("idPurchasingPlant").setValue();
			this.byId("idcompanyCode").setValue();
			this.byId("idvendor").setValue();
			this.byId("selectStatus").setSelectedKey();

			selDept = [];
			selPlant = [];
			selCC = [];
			selVend = [];
			this.onGoPress();

			if (this._plantTable) {
				this._plantTable.removeSelections(true);
			}
			if (this._departmentTable) {
				this._departmentTable.removeSelections(true);
			}
			if (this._companyTable) {
				this._companyTable.removeSelections(true);
			}
			if (this._vendorTable) {
				this._vendorTable.removeSelections(true);
			}
		},

		// function for scrolling to top of table
		scrollUp: function(oEvent) {
			var oTable = this.byId("oinvoice");
			if (oTable.getItems().length > 0) {
				oTable.scrollToIndex(0);
			}
		},

		// navigating to the display view on click of table row
		onNavigate: function(oEvent) {

			// fetching the current row doc num, po num, request id
			var docId = oEvent.getSource().getBindingContext("poModel").getProperty("Belnr");
			var ponum = oEvent.getSource().getBindingContext("poModel").getProperty("Ebeln");
			var reqId = oEvent.getSource().getBindingContext("poModel").getProperty("ReqId");
			if (ponum === "") {
				ponum = "empty";
			}
			var r = this.getOwnerComponent().getRouter();
			if (reqId) {
				r.navTo("dispdp", {
					reqId: reqId
				}, true);
			} else if (docId) {
				r.navTo("disp", {
					docId: docId,
					ponum: ponum
				}, true);
			} else {
				sap.m.MessageBox.error("Document/ Request ID is missing!");
			}
		},

		// function called on click of go button to fetch data
		onGoPress: function() {
			var oModel, sPath;
			// setting the entity set if the selection is invoice w po, w/o po or credit note
			if (poFlag === 0 || poFlag === 1 || poFlag === 3 || poFlag === 5) {
				oModel = this.getOwnerComponent().getModel(); // OData model
				sPath = "/PODETAILSSet";
				this.byId("colReq").setVisible(false);
				this.byId("col0").setVisible(true);
				this.byId("column3").setVisible(true);
				this.byId("column4").setVisible(true);

			}
			// setting the entity set if selection is down payment
			else if (poFlag === 4) {
				oModel = this.getOwnerComponent().getModel("dpModel"); // OData model
				sPath = "/DOWNPAYDETAILSSet";
				this.byId("colReq").setVisible(true);
				this.byId("col0").setVisible(false);
				this.byId("column3").setVisible(false);
				this.byId("column4").setVisible(false);
			}

			var poModel = this.getView().getModel("poModel");
			var filters = [];

			/////// New code by jd on 21/9/2024
			function createFilter(fieldName, values) {
				if (values.length === 0) return null;
				var a = [];
				values.forEach(function(value) {
					a.push(fieldName + " eq '" + value + "'");
				}.bind(this));
				var all = "(" + a.join(" or ") + ")";
				return all;
			}
			var selStatus = [];
			if (this.byId("selectStatus").getSelectedItem()) {
				selStatus.push(this.byId("selectStatus").getSelectedItem().getText());
			}

			// Build filter strings for each field
			if (selStatus.length > 0) {
				var selectfilter = createFilter("Remarks", selStatus);
				filters.push(selectfilter);
			}
			if (selPlant.length > 0) {
				var plantFilter = createFilter("Werks", selPlant);
				filters.push(plantFilter);
			}
			if (selVend.length > 0) {
				var vendorFilter = createFilter("Lifnr", selVend);
				filters.push(vendorFilter);
			}
			if (selCC.length > 0) {
				var companyCodeFilter = createFilter("Bukrs", selCC);
				filters.push(companyCodeFilter);
			}
			if (selDept.length > 0) {
				var departmentFilter = createFilter("Department", selDept);
				filters.push(departmentFilter);
			}
			var filterString;
			if (filters.length === 0) {
				filterString = "";
			} else {
				filterString = filters.join(" and ");
			}

			//Code for date filter 		
			var oDateFormat = DateFormat.getDateInstance({
				pattern: "yyyyMMdd"
			});
			if (this.from && this.to) {
				var stdt = oDateFormat.format(this.from);
				var enddt = oDateFormat.format(this.to);

				// Ading date filter to existing filter string 
				var datefilter = "(CreatedOn ge '" + stdt + "' and CreatedOn le '" + enddt + "')";
				if (filterString === "") {
					filterString = datefilter;
				} else {
					filterString = filterString + " and " + datefilter;
				}
			}

			// Read data from the OData service
			oModel.read(sPath, {
				urlParameters: {
					"$filter": filterString
				},
				success: function(oData) {
					poModel.setProperty("/Items", oData.results);
				},
				error: function(oError) {
					sap.m.MessageToast.show("Error fetching line items");
				}
			});
		},

		// function to scroll to the last record whenever table is updated
		onUpdateFinishedview: function(oEvent) {
			var oTable = oEvent.getSource();
			if (oTable.getItems().length > 0) {
				var oLength = oTable.getItems().length - 1;
				oTable.scrollToIndex(oLength);
			}
		},

		// function called when radio button is selected
		handleradio: function(oEvent) {
			radio = oEvent.getSource().getSelectedButton();
			poFlag = 0; // flag for with PO

			if (radio.getId().includes("invWoPO")) {
				poFlag = 1; // flag for Without PO
			} else if (radio.getId().includes("dpWoPO")) {
				poFlag = 4; //Down Paymnt request
			} else if (radio.getId().includes("dpcn")) {
				poFlag = 5; //Credit note
			}
		},

		// function called on click of Create button
		onpressCreateBtn: function(oEvent) {
			radio = this.byId("poreq").getSelectedButton();
			if (poFlag === 1) {
				this.opencreatewpo();
			} else if (poFlag === 0) {
				this.opencreate();
			} else if (poFlag === 4) {
				this.opencreatereq();
			} else if (poFlag === 5) {
				this.opencreatecn();
			}
		},

		// function clicked when edit button of table row  is clicked
		onEditItem: function(oEvent) {
			if (this.byId("colReq").getVisible()) {
				this.onEditRequest(oEvent);

			} else {
				this.onEditPress(oEvent);
			}
		},

		// function called if down payment details are edited
		onEditRequest: function(oEvent) {
			dpedit = 1;
			this.createdDoc = "";
			this.el = "";
			var oItem = oEvent.getSource().getParent(); // Get the parent of the Button which is the ColumnListItem
			var oContext = oItem.getBindingContext("poModel"); // Get the binding context from poModel
			var sReq = oContext.getProperty("ReqId"); // Get the document number
			this.po = oContext.getProperty("Ebeln");
			this.createdDoc = sReq;
			var oView = this.getView();
			// opening createreq fragment in edit mode
			if (!this.reqDialog) {
				this.reqDialog = sap.ui.xmlfragment(oView.getId(), "invoice.ZInvoiceApp.view.createreq", this);
			}
			this.fetchDataForEditReq(sReq);
			this.reqDialog.open();
		},

		// function for fetching down payment details to be displayed in the down payment edit screen
		fetchDataForEditReq: function(sReq) {
			var oODataModel = this.getView().getModel("dpModel"); // Assuming default OData model is used
			var oResultModel1 = new sap.ui.model.json.JSONModel();

			oODataModel.read("/DOWNPAYITEMSet", {
				filters: [new sap.ui.model.Filter("Req_Id", sap.ui.model.FilterOperator.EQ, sReq)],
				success: function(oDataItems) {
					if (oDataItems.results && oDataItems.results.length > 0) {
						oResultModel1.setProperty("/Items", oDataItems.results);
					} else {
						sap.m.MessageToast.show("No line items found for Belnr: " + sReq);
					}
					oODataModel.read("/DOWNPAYHEADERSet", {
						filters: [new sap.ui.model.Filter("Req_Id", sap.ui.model.FilterOperator.EQ, sReq)],
						success: function(oDataHeader) {
							if (oDataHeader.results && oDataHeader.results.length > 0) {
								oResultModel1.setProperty("/Header", oDataHeader.results[0]);
								oResultModel1.setProperty("/Header/Ebeln", this.po);
								this._calculatedTotal = oDataHeader.results[0].TotalDownPay;
								this.ccfilter = oDataHeader.results[0].Bukrs;
								this.app1 = oDataHeader.results[0].App1;
								this.app2 = oDataHeader.results[0].App2;
								this.app3 = oDataHeader.results[0].App3;
								this.venfilter = oDataHeader.results[0].Lifnr;
								this.lifnr = oDataHeader.results[0].Lifnr;
								this.plant = oDataHeader.results[0].Werks;
								this.el = oDataHeader.results[0].EL;
								this.text = oDataHeader.results[0].Text;
								this.venname = oDataHeader.results[0].Name1;
								if (this.el === "X") {
									this.byId("checkEL1").setSelected(true);
								} else {
									this.byId("checkEL1").setSelected(false);
								}
								if (oDataHeader.results[0].Remarks === "INITIATED") {
									this.byId("createbtnreq").setEnabled(false);
								} else {
									this.byId("createbtnreq").setEnabled(true);
								}
							} else {
								sap.m.MessageToast.show("No header data found for Belnr: " + sReq);
							}
							// Bind the new model to the fragment
							this.reqDialog.setModel(oResultModel1, "resultModel");
							this.byId("reqTiltle").setText("Change Down Payment Request");
							this.byId("sfRequestedit").setVisible(true);
							this.byId("sfRequest").setVisible(false);
							this.byId("selDP").setVisible(false);
							this.byId("btnClear").setVisible(false);
							this.byId("tbDpWpo").setVisible(true);
							this.byId("createbtnreq").setText("Update");
							this.byId("uploadbtnreq").setEnabled(true);
							var afilter;
							if (this.po !== "") { //WITH PO
								this.byId("inpPOch").setVisible(true);
								this.byId("downpaymentreqPO").setVisible(true);
								this.byId("downpaymentreq").setVisible(false);
								this.byId("inpPoAmountch").setVisible(true);
								this.byId("inpPercentch").setVisible(true);
								this.byId("checkEL1").setEditable(false);
								this.byId("inpCompCodech").setEditable(false);
								this.byId("inpVendorCodech").setEditable(false);

								afilter = [new Filter("TotalDownPay", FilterOperator.EQ, this._calculatedTotal),
									new Filter("Ebeln", FilterOperator.EQ, this.po)
								];
							} else { // WITHOUT PO
								this.byId("inpPOch").setVisible(false);
								this.byId("downpaymentreqPO").setVisible(false);
								this.byId("downpaymentreq").setVisible(true);
								this.byId("inpPoAmountch").setVisible(false);
								this.byId("inpPercentch").setVisible(false);
								afilter = [new Filter("TotalDownPay", FilterOperator.EQ, this._calculatedTotal),
									new Filter("Werks", FilterOperator.EQ, this.plant)
								];
								if (this.el === "X") {
									afilter.push(new Filter("EL", FilterOperator.EQ, this.el));
								}
							}

							// fetching approvers for editing downpayment 
							odataModel = this.getOwnerComponent().getModel("dpModel");
							this.fillApprover1(afilter, function() {}.bind(this));

							// fetching attachments of down payment request
							this.getAttachment2();
						}.bind(this),
						error: function(oError) {
							sap.m.MessageToast.show("Error fetching header data for Belnr: " + sReq);
						}
					});
				}.bind(this),
				error: function(oError) {
					sap.m.MessageToast.show("Error fetching line items for Belnr: " + sReq);
				}
			});
		},

		// function for validating down payment amounts called when downpayment amount is changed 
		validateAmt: function(oEvent) {
			var a = oEvent.getParameter("value");
			var b;
			if (this.byId("createbtnreq").getText().includes("Create")) {
				b = this.byId("inpPoAmount").getValue();
			} else {
				b = this.byId("inpPoAmountch").getValue();
			}

			if (parseFloat(a) > parseFloat(b)) {
				oEvent.getSource().setValue();
				sap.m.MessageToast.show("Down Payment amount should not be more than PO Amount");
			} else {
				var b1 = this.byId("downpaymentreqPO").getItems();
				var totValue = 0;
				b1.forEach(function(oItem) {
					var amt2 = parseFloat(oItem.getCells()[5].getValue());
					totValue = totValue + amt2;
				});
				this.byId("inpAmount").setValue(totValue);
			}
		},

		// function called if invoice or credit note details are edited
		onEditPress: function(oEvent) {
			this.updateFlag = "";
			var oItem = oEvent.getSource().getParent(); // Get the parent of the Button which is the ColumnListItem
			var oContext = oItem.getBindingContext("poModel"); // Get the binding context from poModel
			var sBelnr = oContext.getProperty("Belnr"); // Get the document number
			this.po = oContext.getProperty("Ebeln");
			this.createdDoc = sBelnr;
			this.el = "";
			var oODataModel = this.getView().getModel(); // Assuming default OData model is used
			var aFilters = [new sap.ui.model.Filter("Belnr", sap.ui.model.FilterOperator.EQ, sBelnr)];
			poFlag = 3;
			if (!this.qDialog) {
				this.qDialog = sap.ui.xmlfragment("invoice.ZInvoiceApp.view.change", this);
			}

			this.fetchDataForEdit(sBelnr);
			oAttachModel = new JSONModel({
				results: []
			});

			sap.ui.getCore().byId("Attach_list_chg").setModel(oAttachModel);
			// sap.ui.getCore().byId("alist").setModel(oAttachModel);

			setTimeout(function() {
				this.qDialog.open();
			}.bind(this), 1000);

		},

		// function to close change fragment for invoice
		closepress1: function(oEvent) {
			this.qDialog.close();
			this.onGoPress();
		},

		// function for fetching invoice / credit note details to be displayed in the change invoice screen
		fetchDataForEdit: function(sBelnr) {
			var oODataModel = this.getOwnerComponent().getModel(); // Assuming default OData model is used
			var oResultModel1 = new sap.ui.model.json.JSONModel();
			var itemcount = 0;
			// Fetch data from MMITEMSet
			oODataModel.read("/MMITEMSet", {
				filters: [new sap.ui.model.Filter("Belnr", sap.ui.model.FilterOperator.EQ, sBelnr)],
				success: function(oDataItems) {
					if (oDataItems.results && oDataItems.results.length > 0) {
						oResultModel1.setProperty("/Items", oDataItems.results);
						this.plant = oDataItems.results[0].Werks;
						itemcount = oDataItems.results.length;
						sap.ui.getCore().byId("btnUpdatechng").setEnabled(true);
					} else {

						sap.m.MessageToast.show("No line items found for Belnr: " + sBelnr + "," + itemcount);
					}

					// Fetch data from MMHEADERSet
					oODataModel.read("/MMHEADERSet", {
						filters: [new sap.ui.model.Filter("Belnr", sap.ui.model.FilterOperator.EQ, sBelnr)],
						success: function(oDataHeader) {
							if (oDataHeader.results && oDataHeader.results.length > 0) {
								oResultModel1.setProperty("/WERKS", this.plant);
								oResultModel1.setProperty("/Header", oDataHeader.results[0]);
								this._calculatedTotal = oDataHeader.results[0].InvVal;
								this.ccfilter = oDataHeader.results[0].Bukrs;
								this.app1 = oDataHeader.results[0].App1;
								this.app2 = oDataHeader.results[0].App2;
								this.app3 = oDataHeader.results[0].App3;
								this.venfilter = oDataHeader.results[0].Lifnr;
								this.lifnr = oDataHeader.results[0].Lifnr;
								this.el = oDataHeader.results[0].EL;
								this.rem = oDataHeader.results[0].Remarks;
								this.doctype = oDataHeader.results[0].Blart;
								this.gstinv = oDataHeader.results[0].GstInvNo;
								this.comminv = oDataHeader.results[0].CommInvNo;
								if (this.el === "X") {
									sap.ui.getCore().byId("checkELchng").setSelected(true);
								} else {
									sap.ui.getCore().byId("checkELchng").setSelected(false);
								}
								// console.log("this._calculatedTotal", parseFloat(this._calculatedTotal));
								if (this.rem === "INITIATED") {
									sap.ui.getCore().byId("btnUpdatechng").setEnabled(false);
								} else if (this.rem === "REJECTED" || this.rem === "") {
									sap.ui.getCore().byId("btnUpdatechng").setEnabled(true);
								}
								if (itemcount === 0) {
									sap.ui.getCore().byId("btnUpdatechng").setEnabled(false);

								}

							} else {
								sap.m.MessageToast.show("No header data found for Belnr: " + sBelnr);
							}
							// Bind the new model to the fragment
							this.qDialog.setModel(oResultModel1, "resultModel1");

							var afilter = [new Filter("InvVal", FilterOperator.EQ, this._calculatedTotal),
								new Filter("Werks", FilterOperator.EQ, this.plant)
							];
							if (this.po !== "" && this.doctype !== "KG") {
								afilter.push(new Filter("Ebeln", FilterOperator.EQ, this.po));
							} else if (this.el === "X") {
								afilter.push(new Filter("EL", FilterOperator.EQ, this.el));
							}
							odataModel = this.getOwnerComponent().getModel();
							this.fillApprover1(afilter, function() {

							}.bind(this));
							this.setwpoColumns();

							this.getAttachment2();
						}.bind(this),
						error: function(oError) {
							sap.m.MessageToast.show("Error fetching header data for Belnr: " + sBelnr);
						}
					});
				}.bind(this),
				error: function(oError) {
					sap.m.MessageToast.show("Error fetching line items for Belnr: " + sBelnr);
				}
			});
		},

		// function to display coulmns for invoice and credit note
		setwpoColumns: function() {

			var oTable = sap.ui.getCore().byId("myTable");
			var oTable2 = sap.ui.getCore().byId("myTablechng");
			var oTable3 = sap.ui.getCore().byId("tblItemscnchng");

			sap.ui.getCore().byId("txtPlantchg").setShowValueHelp(false);
			sap.ui.getCore().byId("txtcompcodechng").setVisible(false);
			if (this.doctype === "KG") { // Credit Note
				sap.ui.getCore().byId("docTypcn").setVisible(true);
				oTable.setVisible(false);
				oTable2.setVisible(false);
				oTable3.setVisible(true);
				sap.ui.getCore().byId("dlgTitle").setText("Change Credit note");
				sap.ui.getCore().byId("refnochng").setVisible(true);
				sap.ui.getCore().byId("txtveninvchng").setVisible(true);

				sap.ui.getCore().byId("txtcompcodechng").setVisible(true);
				sap.ui.getCore().byId("fychng").setVisible(true);
				sap.ui.getCore().byId("txtPlantchg").setVisible(true);

				sap.ui.getCore().byId("txtDeptchng").setVisible(false);
				sap.ui.getCore().byId("txtTaxStatuschng").setVisible(false);
				sap.ui.getCore().byId("txtunplannedchng").setVisible(false);
				sap.ui.getCore().byId("txtTermPaymentchng").setVisible(false);
				sap.ui.getCore().byId("txtPaymentDescchng").setVisible(false);
				sap.ui.getCore().byId("txtInvvaluechng").setVisible(false);
				sap.ui.getCore().byId("txtTaxchng").setVisible(false);
				sap.ui.getCore().byId("txtInvvaluechng1").setVisible(true);
				sap.ui.getCore().byId("txtTaxchng1").setVisible(true);

				sap.ui.getCore().byId("txtcomminvoicechng").setVisible(false);
				sap.ui.getCore().byId("ocomminvoicedatchng").setVisible(false);
				sap.ui.getCore().byId("txtcompanychng").setVisible(false);
				sap.ui.getCore().byId("obasedatechng").setVisible(false);
				sap.ui.getCore().byId("oduedatechng").setVisible(false);

				sap.ui.getCore().byId("txtmsmechng").setVisible(false);
				sap.ui.getCore().byId("txtunadjustedchng").setVisible(false);
				sap.ui.getCore().byId("txtbankAcchg").setVisible(false);
				sap.ui.getCore().byId("txtAcHoderchg").setVisible(false);
				sap.ui.getCore().byId("txtIfscchg").setVisible(false);

			} else { // invoice
				sap.ui.getCore().byId("docTypcn").setVisible(false);
				oTable3.setVisible(false);
				sap.ui.getCore().byId("refnochng").setVisible(false);
				sap.ui.getCore().byId("txtveninvchng").setVisible(false);
				sap.ui.getCore().byId("txtcompcodechng").setVisible(false);
				sap.ui.getCore().byId("fychng").setVisible(false);

				sap.ui.getCore().byId("txtDeptchng").setVisible(true);
				sap.ui.getCore().byId("txtTaxStatuschng").setVisible(true);
				sap.ui.getCore().byId("txtunplannedchng").setVisible(true);
				sap.ui.getCore().byId("txtTermPaymentchng").setVisible(true);
				sap.ui.getCore().byId("txtPaymentDescchng").setVisible(true);
				sap.ui.getCore().byId("txtInvvaluechng").setVisible(true);
				sap.ui.getCore().byId("txtTaxchng").setVisible(true);
				sap.ui.getCore().byId("txtInvvaluechng1").setVisible(false);
				sap.ui.getCore().byId("txtTaxchng1").setVisible(false);

				sap.ui.getCore().byId("txtcomminvoicechng").setVisible(true);
				sap.ui.getCore().byId("ocomminvoicedatchng").setVisible(true);
				sap.ui.getCore().byId("txtcompanychng").setVisible(true);
				sap.ui.getCore().byId("obasedatechng").setVisible(true);
				sap.ui.getCore().byId("oduedatechng").setVisible(true);

				sap.ui.getCore().byId("txtmsmechng").setVisible(true);
				sap.ui.getCore().byId("txtunadjustedchng").setVisible(true);
				sap.ui.getCore().byId("txtbankAcchg").setVisible(true);
				sap.ui.getCore().byId("txtAcHoderchg").setVisible(true);
				sap.ui.getCore().byId("txtIfscchg").setVisible(true);
				if (this.po === "") { // without po

					sap.ui.getCore().byId("checkELchng").setVisible(true);
					sap.ui.getCore().byId("dlgTitle").setText("Change Without PO Invoice");
					sap.ui.getCore().byId("txtPlantchg").setVisible(true);
					oTable.getColumns()[3].setVisible(false);
					oTable.getColumns()[4].setVisible(false);
					oTable.getColumns()[6].setVisible(false);
					oTable.getColumns()[8].setVisible(false);
					oTable.getColumns()[13].setVisible(false);
					oTable.getColumns()[14].setVisible(false);
					oTable.getColumns()[18].setVisible(false);

					oTable.getColumns()[0].getHeader().setText("GL Account");
					oTable.getColumns()[2].getHeader().setText("WBS Element");
					sap.ui.getCore().byId("btnDel").setEnabled(false);
					sap.ui.getCore().byId("btnDel1").setEnabled(false);
					oTable.getItems().forEach(function(oItem) {
						oItem.getCells()[2].bindText("resultModel1>WBS_ELEMENT");
					}.bind(this));

					oTable.setVisible(true);
					oTable2.setVisible(false);
					if (this.rem === "REJECTED" || this.rem === "") {
						sap.ui.getCore().byId("txtPlantchg").setShowValueHelp(true);
						sap.ui.getCore().byId("txtcompcodechng").setVisible(true);
						oTable.setVisible(false);
						oTable2.setVisible(true);
						oTable2.getColumns()[3].setVisible(false);
						oTable2.getColumns()[4].setVisible(false);
						oTable2.getColumns()[6].setVisible(false);
						oTable2.getColumns()[8].setVisible(false);
						oTable2.getColumns()[13].setVisible(false);
						oTable2.getColumns()[14].setVisible(false);
						oTable2.getColumns()[18].setVisible(false);
						oTable2.getColumns()[0].getHeader().setText("GL Account");
						oTable2.getColumns()[2].getHeader().setText("WBS Element");

						if (oTable2.getItems().length === 0) {
							sap.ui.getCore().byId("btnDel").setEnabled(false);
						} else {
							sap.ui.getCore().byId("btnDel").setEnabled(true);
							oTable2.getItems().forEach(function(oItem) {
								oItem.getCells()[2].bindValue("resultModel1>WBS_ELEMENT");
							}.bind(this));
						}
					}
				} else { // with PO
					sap.ui.getCore().byId("checkELchng").setVisible(false);
					sap.ui.getCore().byId("dlgTitle").setText("Change With PO Invoice");
					sap.ui.getCore().byId("txtPlantchg").setVisible(false);
					oTable.getColumns()[3].setVisible(true);
					oTable.getColumns()[4].setVisible(true);
					oTable.getColumns()[6].setVisible(true);
					oTable.getColumns()[8].setVisible(true);
					oTable.getColumns()[13].setVisible(true);
					oTable.getColumns()[14].setVisible(true);
					oTable.getColumns()[18].setVisible(true);
					oTable.getColumns()[0].getHeader().setText("GRN/SRN");
					oTable.getColumns()[2].getHeader().setText("Cost Center");
					if (oTable.getItems().length === 0) {
						sap.ui.getCore().byId("btnDel1").setEnabled(false);
					} else {
						if (this.rem === "REJECTED") {
							sap.ui.getCore().byId("btnDel1").setEnabled(true);
						}
						oTable.getItems().forEach(function(oItem) {
							oItem.getCells()[2].bindText("resultModel1>CostCenter");
						}.bind(this));
					}
					oTable.setVisible(true);
					oTable2.setVisible(false);
					sap.ui.getCore().byId("txtDeptchng").setEditable(false);
					sap.ui.getCore().byId("txtsuppnamechng").setEditable(false);
					sap.ui.getCore().byId("txtbankAcchg").setEditable(false);
				}
			}
		},

		// eventhandler for checking item count and enabling 'AddItem' button
		checkAddItems: function(oevent) {
			var t = oevent.getSource();
			if (t.getItems().length === 0) {
				sap.ui.getCore().byId("btnAddchwpo").setEnabled(true);
			}
		},

		// fuction for delete items if rejected invoice
		onDelUpdate: function(oe) {

			// odata call with deletion flag to update the invoice
			var invval = sap.ui.getCore().byId("txtInvvaluechng").getValue();
			var invoiceDate = sap.ui.getCore().byId("oinvoicedatechng").getValue();
			var commInvoiceDate = sap.ui.getCore().byId("ocomminvoicedatchng").getValue();
			var baseDate = sap.ui.getCore().byId("obasedatechng").getValue();
			var dueDate = sap.ui.getCore().byId("oduedatechng").getValue();

			if (invoiceDate && !invoiceDate.includes("-")) {
				invoiceDate = invoiceDate.substr(0, 4) + "-" + invoiceDate.substr(4, 2) + "-" + invoiceDate.substr(6, 2);
			}
			if (commInvoiceDate && !commInvoiceDate.includes("-")) {
				commInvoiceDate = commInvoiceDate.substr(0, 4) + "-" + commInvoiceDate.substr(4, 2) + "-" + commInvoiceDate.substr(6, 2);
			}
			if (baseDate && !baseDate.includes("-")) {
				baseDate = baseDate.substr(0, 4) + "-" + baseDate.substr(4, 2) + "-" + baseDate.substr(6, 2);
			}
			var oHeader = {
				"EL": this.el,
				"Belnr": sap.ui.getCore().byId("docnodchng").getValue(),
				"Ebeln": this.po,
				"Lifnr": this.lifnr,
				"Name1": sap.ui.getCore().byId("txtsuppnamechng").getValue(),
				"GstLocation": sap.ui.getCore().byId("txtgstlocchng").getValue(),
				"GstNo": sap.ui.getCore().byId("txtgstnochng").getValue(),
				"Msme": sap.ui.getCore().byId("txtmsmechng").getValue(),
				"Advance": sap.ui.getCore().byId("txtunadjustedchng").getValue() || "0.00",
				"Bukrs": sap.ui.getCore().byId("txtcompcodechng").getValue(),
				"Name2": sap.ui.getCore().byId("txtcompanychng").getValue(),
				"Department": this.deptName,
				"DepartmentDesc": "",
				"TaxStatus": sap.ui.getCore().byId("txtTaxStatuschng").getValue(),
				"Credit": "",
				"GstInvNo": sap.ui.getCore().byId("txtgstinvoicechng").getValue(),
				"GstInvDate": invoiceDate,
				"CommInvNo": sap.ui.getCore().byId("txtcomminvoicechng").getValue(),
				"CommInvDate": commInvoiceDate,
				"BUPLA": sap.ui.getCore().byId("obusinessplacechng").getValue(),
				"ZTERM": sap.ui.getCore().byId("txtTermPaymentchng").getValue(),
				"BDATE": baseDate,
				"DelCost": sap.ui.getCore().byId("txtunplannedchng").getValue(),
				"DueDate": dueDate,
				"SECCODE": sap.ui.getCore().byId("oseccodechng").getValue(),
				"InvVal": invval,
				"App1": sap.ui.getCore().byId("comboApprover1chng").getSelectedKey(),
				"App2": sap.ui.getCore().byId("comboApprover2chng").getSelectedKey(),
				"App3": sap.ui.getCore().byId("comboApprover3chng").getSelectedKey(),
				"Action": "",
				"Long_Text": sap.ui.getCore().byId("oRemarkschng").getValue(),
				"ACC_NO": sap.ui.getCore().byId("txtbankAcchg").getValue(),
				"ACC_NAME": sap.ui.getCore().byId("txtAcHoderchg").getValue(),
				"IFSC_CODE": sap.ui.getCore().byId("txtIfscchg").getValue(),

				"TOTAL_TAX": sap.ui.getCore().byId("txtTaxchng").getValue(),

				"HeaderToItem": [] // Initialize line items array
			};

			var oTable;
			if (this.po === "") {
				oTable = sap.ui.getCore().byId("myTablechng"); // without PO
			} else {
				oTable = sap.ui.getCore().byId("myTable"); // with PO
			}
			var aTableItems = oTable.getItems();

			aTableItems.forEach(function(oItem) {
				oItem.setSelected(true); // Select the item
				var oContext = oItem.getBindingContext(); // Get binding context of the row
				var oCells = oItem.getCells(); // Get cells of the row
				var wbs, cc, desc, gsrn, matname, taxcd, recqty, unit, rate, gst, amt, hsn;
				var sLOEKZ = "X";
				if (this.po === "") {
					cc = "";
					desc = "";
					wbs = oCells[2].getValue();
					gsrn = oCells[0].getValue();
					matname = oCells[1].getValue();
					taxcd = oCells[5].getValue();
					recqty = oCells[7].getValue();
					unit = oCells[9].getValue();
					rate = oCells[10].getValue();
					gst = oCells[11].getValue() || "0.00";
					amt = oCells[12].getValue();
					hsn = oCells[17].getValue();
				} else {
					wbs = oCells[21].getText();
					cc = oCells[16].getText();
					desc = oCells[2].getText();
					gsrn = oCells[0].getText();
					matname = oCells[1].getText();
					taxcd = oCells[5].getText();
					recqty = oCells[7].getText();
					unit = oCells[9].getText();
					rate = oCells[10].getText();
					gst = oCells[11].getText() || "0.00";
					amt = oCells[12].getText();
					hsn = oCells[17].getText();
					// hsn = oCells[17].getValue();
				}
				oHeader.HeaderToItem.push({
					"Belnr": oCells[19].getText(),
					"Line_item": oCells[20].getText(),
					"Ebeln": oCells[3].getText(),
					"PoItem": oCells[4].getText(),
					"GrnSrn": gsrn,
					"Matnr": oCells[15].getText(),
					"Name3": matname,
					"CostCenter": cc,
					"WBS_ELEMENT": wbs,
					"Description": desc,
					"Quantity": oCells[6].getText(),
					"RecQty": recqty,
					"BalQty": oCells[8].getText(),
					"Unit": unit,
					"Rate": rate,
					"GstPerc": gst,
					"Amount": amt,
					"TaxCode": taxcd,
					"HsnSac": hsn,
					"Werks": oCells[18].getText(),
					"Loekz": sLOEKZ, // Set LOEKZ based on selection status
					DELIVERY_COST: oCells[13].getText() || "0.00",
					DEL_TAX_CODE: oCells[14].getText() || ""
				});
			}.bind(this));
			var oModel = this.getOwnerComponent().getModel();
			BusyIndicator.show(0);
			///// added by jd on 7mar25

			this.btn = oe.getSource();

			oModel.create("/MMHEADERSet", oHeader, {
				success: function(oResponse) {
					BusyIndicator.hide();
					MessageBox.show("Line Items deleted successfully!");
					this.updateFlag = "deleted";
					sap.ui.getCore().byId("btnUpdatechng").setEnabled(false);
					console.log(this.btn);
					this.btn.setEnabled(false);
				}.bind(this),
				error: function(oError) {
					BusyIndicator.hide();
					var errMsg = "";
					try {
						errMsg = JSON.parse(oError.responseText).error.message.value;
					} catch (e) {
						errMsg = oError.responseText;
					}
					MessageBox.error("Error deleting items: " + errMsg);
				}.bind(this)
			});

			// if (this.po === "") {
			var j = new JSONModel();
			oTable.setModel(j, "resultModel1"); // without PO
			// }

		},

		// Value help request for Plant on Worklist View
		onValueHelpRequestPurchasingPlant: function(oEvent) {
			// creating and opening pland dialog
			if (!this._purchasingPlantDialog) {
				this._purchasingPlantDialog = new sap.m.Dialog({
					title: "Select Purchasing Plant",
					contentWidth: "500px",

					beginButton: new sap.m.Button({
						text: "Select",
						press: this.onSelectPurchasingPlant.bind(this) // Handle multi-select values
					}),
					endButton: new sap.m.Button({
						text: "Cancel",
						press: function() {
							this._purchasingPlantDialog.close();
						}.bind(this)
					})
				});
				// Add a SearchField for searching plants
				var searchField = new sap.m.SearchField({
					placeholder: "Search for Plants or Descriptions",
					liveChange: this.onSearchPlant.bind(this)
				});
				this._purchasingPlantDialog.addContent(searchField);

				// Create the table
				this._plantTable = new sap.m.Table({
					mode: "MultiSelect",
					columns: [
						new sap.m.Column({
							header: new sap.m.Label({
								text: "Plant"
							})
						}),
						new sap.m.Column({
							header: new sap.m.Label({
								text: "Description"
							})
						})
					],
					items: {
						path: '/PLANTSet',
						template: new sap.m.ColumnListItem({
							cells: [
								new sap.m.Text({
									text: "{WERKS}"
								}), // Plant code
								new sap.m.Text({
									text: "{NAME1}"
								}) // Plant description
							]
						})
					}
				});

				// Add the content to the dialog
				this._purchasingPlantDialog.addContent(this._plantTable);

				this.getView().addDependent(this._purchasingPlantDialog);
			}
			this._purchasingPlantDialog.setModel(pModel);
			this._purchasingPlantDialog.open();
		},

		// Function to handle search for Plant f4 on worklist view
		onSearchPlant: function(oEvent) {
			var query = oEvent.getParameter("newValue"); // Get the search query
			var binding = this._purchasingPlantDialog.getContent()[1].getBinding("items"); // Get the table binding
			var plantFilter = [];
			var filters = [];
			if (query) {
				plantFilter = [new Filter("WERKS", FilterOperator.Contains, query),
					new sap.ui.model.Filter("NAME1", sap.ui.model.FilterOperator.Contains, query)
				];
				filters = new sap.ui.model.Filter(plantFilter, false);
			}
			// Apply filters to the binding
			binding.filter(filters, "Application");
		},

		// Function to handle selection of multiple plants
		onSelectPurchasingPlant: function() {
			selPlant = [];
			var selectedItems = this._purchasingPlantDialog.getContent()[1].getSelectedItems(); // Get selected rows

			var selectedValues = selectedItems.map(function(item) {
				selPlant.push(item.getCells()[0].getText());
				return item.getCells()[0].getText();
			});
			var resultModel = this.getView().getModel("poModel");
			resultModel.setProperty("/PLANTSet", selPlant); // Set the value to the model
			this._purchasingPlantDialog.close(); // Close the dialog
		},

		// Value help request for Vendor on Worklist View
		onValueHelpRequestVendor: function(oEvent) {
			// creating and opening vendor dialog
			if (!this._vendorDialog) {
				this._vendorDialog = new sap.m.Dialog({
					title: "Select Vendor",
					contentWidth: "500px",
					beginButton: new sap.m.Button({
						text: "Select",
						press: this.onSelectVendor.bind(this) // Handle multi-select values
					}),
					endButton: new sap.m.Button({
						text: "Cancel",
						press: function() {
							this._vendorDialog.close();
						}.bind(this)
					})
				});

				var searchField2 = new sap.m.SearchField({
					placeholder: "Search for Vendors",
					liveChange: this.onSearchVendor.bind(this)
				});
				this._vendorDialog.addContent(searchField2);

				// Create the table
				this._vendorTable = new sap.m.Table({
					mode: "MultiSelect",
					columns: [
						new sap.m.Column({
							header: new sap.m.Label({
								text: "Vendor"
							})
						}),
						new sap.m.Column({
							header: new sap.m.Label({
									text: "Vendor Name"
								}) // Assuming you have a name/description field
						})
					],
					items: {
						path: '/VENDORSet', // Bind to your OData entity set for vendors
						template: new sap.m.ColumnListItem({
							cells: [
								new sap.m.Text({
									text: "{LIFNR}"
								}), // Vendor code
								new sap.m.Text({
									text: "{NAME1}"
								}) // Vendor description/name
							]
						})
					}
				});

				// Add the table to the dialog
				this._vendorDialog.addContent(this._vendorTable);
				this.getView().addDependent(this._vendorDialog);
			}
			this._vendorDialog.setModel(vModel);
			this._vendorDialog.open();
		},

		// Function to handle vendor search
		onSearchVendor: function(oEvent) {
			var query = oEvent.getParameter("newValue"); // Get the search query
			var binding2 = this._vendorDialog.getContent()[1].getBinding("items"); // Get the table binding
			// Prepare filters
			var vendorFilter = [];
			var filters = [];
			if (query) {
				vendorFilter = [new Filter("LIFNR", FilterOperator.Contains, query),
					new sap.ui.model.Filter("NAME1", sap.ui.model.FilterOperator.Contains, query)
				];
				filters = new sap.ui.model.Filter(vendorFilter, false);
			}
			// Apply filters to the binding
			binding2.filter(filters, "Application");
		},

		//  fuction called on selection of vendors
		onSelectVendor: function() {
			selVend = [];
			var selectedItems = this._vendorDialog.getContent()[1].getSelectedItems(); // Get selected rows

			var selectedValues = selectedItems.map(function(item) {
				selVend.push(item.getCells()[0].getText());
				return item.getCells()[0].getText(); // Get the 'Department' (Purchasing Group) text from the first cell of each selected row
			});

			var resultModel = this.getView().getModel("poModel");
			resultModel.setProperty("/VENDORSet", selVend); // Set the value to the model
			this._vendorDialog.close(); // Close the dialog
		},

		// Value help request for CompanyCode on Worklist View
		onValueHelpRequestCompanyCode: function(oEvent) {
			// creating and opening company code dialog
			if (!this._companyCodeDialog) {
				this._companyCodeDialog = new sap.m.Dialog({
					title: "Select Company Code",
					contentWidth: "500px",

					beginButton: new sap.m.Button({
						text: "Select",
						press: this.onSelectCompanyCode.bind(this) // Handle multi-select values
					}),
					endButton: new sap.m.Button({
						text: "Cancel",
						press: function() {
							this._companyCodeDialog.close();
						}.bind(this)
					})
				});

				// Add a SearchField for searching plants
				var searchField2 = new sap.m.SearchField({
					placeholder: "Search for CompanyCode or Descriptions",
					liveChange: this.onSearchCC.bind(this)
				});
				this._companyCodeDialog.addContent(searchField2);

				this._companyTable = new sap.m.Table({
					mode: "MultiSelect", // Enable multi-selection
					columns: [
						new sap.m.Column({
							header: new sap.m.Label({
								text: "Company Code"
							})
						}),
						new sap.m.Column({
							header: new sap.m.Label({
									text: "Company Name"
								}) // Assuming you have a name/description field
						})
					],
					items: {
						path: '/COMPANYCODESet', // Bind to your OData entity set for company codes
						template: new sap.m.ColumnListItem({
							cells: [
								new sap.m.Text({
									text: "{BUKRS}"
								}), // Company code
								new sap.m.Text({
									text: "{BUTXT}"
								}) // Company name/description
							]
						})
					}
				});

				this._companyCodeDialog.addContent(this._companyTable);
				this.getView().addDependent(this._companyCodeDialog);
			}
			this._companyCodeDialog.setModel(cModel);
			this._companyCodeDialog.open();
		},

		// function calle dfor searching comapny code
		onSearchCC: function(oEvent) {
			var query = oEvent.getParameter("newValue"); // Get the search query
			var binding2 = this._companyCodeDialog.getContent()[1].getBinding("items"); // Get the table binding
			// Prepare filters
			var ccFilter = [];
			var filters = [];
			if (query) {
				ccFilter = [new Filter("BUKRS", FilterOperator.Contains, query),
					new sap.ui.model.Filter("BUTXT", sap.ui.model.FilterOperator.Contains, query)
				];
				filters = new sap.ui.model.Filter(ccFilter, false);
			}
			// Apply filters to the binding
			binding2.filter(filters, "Application");
		},

		// function call on selection of company code
		onSelectCompanyCode: function() {
			selCC = [];
			var selectedItems = this._companyCodeDialog.getContent()[1].getSelectedItems(); // Get selected rows
			var selectedValues = selectedItems.map(function(item) {
				selCC.push(item.getCells()[0].getText());
				return item.getCells()[0].getText();
			});

			var resultModel = this.getView().getModel("poModel");
			resultModel.setProperty("/COMPANYCODESet", selCC); // Set the value to the model
			this._companyCodeDialog.close(); // Close the dialog
		},

		// Value help request for Department on Worklist View
		onValueHelpRequestDepartment: function(oEvent) {
			// creating and opening department dialog
			if (!this._departmentDialog) {
				this._departmentDialog = new sap.m.Dialog({
					title: "Select Department",
					contentWidth: "500px",

					beginButton: new sap.m.Button({
						text: "Select",
						press: this.onSelectDepartment.bind(this) // Handle multi-select values
					}),
					endButton: new sap.m.Button({
						text: "Cancel",
						press: function() {
							this._departmentDialog.close();
						}.bind(this)
					})
				});

				// Add a SearchField for searching departments
				var searchField2 = new sap.m.SearchField({
					placeholder: "Search for Departments or Descriptions",
					liveChange: this.onSearchDept.bind(this)
				});
				this._departmentDialog.addContent(searchField2);

				this._departmentTable = new sap.m.Table({
					mode: "MultiSelect", // Enable multi-selection
					columns: [
						new sap.m.Column({
							header: new sap.m.Label({
									text: "Purchasing Group"
								}) // Department
						}),
						new sap.m.Column({
							header: new sap.m.Label({
									text: "Description"
								}) // Assuming you have a description
						})
					],
					items: {
						path: '/PURGROUPSet', // Bind to your OData entity set for departments (Purchasing Group)
						template: new sap.m.ColumnListItem({
							cells: [
								new sap.m.Text({
									text: "{EKGRP}"
								}), // Purchasing group ID
								new sap.m.Text({
									text: "{EKNAM}"
								}) // Purchasing group name/description
							]
						})
					}
				});
				this._departmentDialog.addContent(this._departmentTable);
				this.getView().addDependent(this._departmentDialog);
			}
			this._departmentDialog.setModel(dModel);
			this._departmentDialog.open();
		},

		// function code to search deparments
		onSearchDept: function(oEvent) {
			var query = oEvent.getParameter("newValue"); // Get the search query
			var binding2 = this._departmentDialog.getContent()[1].getBinding("items"); // Get the table binding
			// Prepare filters
			var deptFilter = [];
			var filters = [];
			if (query) {
				deptFilter = [new Filter("EKGRP", FilterOperator.Contains, query),
					new sap.ui.model.Filter("EKNAM", sap.ui.model.FilterOperator.Contains, query)
				];
				filters = new sap.ui.model.Filter(deptFilter, false);
			}
			// Apply filters to the binding
			binding2.filter(filters, "Application");
		},

		// function called on selection of departments
		onSelectDepartment: function() {
			selDept = [];
			var selectedItems = this._departmentDialog.getContent()[1].getSelectedItems(); // Get selected rows

			var selectedValues = selectedItems.map(function(item) {
				selDept.push(item.getCells()[0].getText());
				return item.getCells()[0].getText(); // Get the 'Department' (Purchasing Group) text from the first cell of each selected row
			});
			var resultModel = this.getView().getModel("poModel");
			resultModel.setProperty("/PURGROUPSet", selDept); // Set the value to the model
			this._departmentDialog.close(); // Close the dialog
		},

		///////////////////////////////////////// CREATE INVOICE WITH / WITHOUT PO ///////////////////////////////

		// function to open create fragment for invoice with po and setting its model
		opencreate: function() {
			this.createdDoc = "";
			this._calculatedTotal = parseInt(0);
			this.el = "";
			var oView = this.getView();
			if (!this.pDialog) {
				this.pDialog = sap.ui.xmlfragment(oView.getId(), "com.crossbilling.ZCross_Company_Billing.view.create", this);
				this.pDialog.setModel(oJSONModel);
			}
			this.pDialog.open();
			oAttachModel = new JSONModel([]);
			setTimeout(function() {
				this.byId("Attach_list").setModel(oAttachModel);
				console.log(this.byId("Attach_list"));
			}.bind(this), 1000);

		},

		// function to close create fragment for invoice with po
		closepress: function() {
			this.pDialog.close();
			this.clearAllData();
			this.onGoPress();
		},

		// Clear screen for invoice with PO
		clearAllData: function() {
			// Clear individual input fields by setting them to empty strings
			this._calculatedTotal = 0;
			this.createdDoc = "";
			this.EL = "";

			if (poFlag === 0) {
				this.byId("pr").setValue(""); // Clear PO No input
			}
			this.createdDoc = "";

			this.byId("txtInvvalue").setValue(""); // Clear Total Invoice Value input
			this.byId("txtTax").setValue(""); // Clear Total Invoice Value input
			this.byId("txtDept").setValue(""); // Clear Department/Purchase Group input
			this.byId("txtTaxStatus").setValue(""); // Clear Tax Status input
			this.byId("txtunplanned").setValue(""); // Clear Unplanned Delivery Cost input
			this.byId("txtTermPayment").setValue(""); // Clear Payment Term input
			this.byId("txtPaymentDesc").setValue(""); // Clear Payment Term input
			this.byId("txtgstinvoice").setValue(""); // Clear GST Invoice No input
			this.byId("oinvoicedate").setDateValue(null); // Clear GST Invoice Date
			this.byId("txtcomminvoice").setValue(""); // Clear Commercial Invoice No input
			this.byId("ocomminvoicedate").setDateValue(null); // Clear Commercial Invoice Date
			this.byId("obusinessplace").setValue(""); // Clear Business Place input
			this.byId("oseccode").setValue(""); // Clear Section Code input
			this.byId("obasedate").setDateValue(null); // Clear Baseline Date input
			this.byId("txtgstno").setValue(""); // Clear GST No input
			this.byId("txtmsme").setValue(""); // Clear MSME Confirmation input
			this.byId("txtunadjusted").setValue(""); // Clear Unadjusted Advance input
			this.byId("oduedate").setDateValue(null); // Clear Due Date
			this.byId("txtcompany").setValue("");
			this.byId("uploadbtn").setEnabled(false);
			this.byId("createbtn").setEnabled(true);
			this.byId("oRemarks").setValue("");

			this.byId("tblItemsPO").removeSelections();
			var oModel = new sap.ui.model.json.JSONModel();
			this.pDialog.setModel(oModel, "resultModel");
			aModel = new JSONModel();
			this.byId("comboApprover1").setModel(aModel);
			this.byId("comboApprover2").setModel(aModel);
			this.byId("comboApprover3").setModel(aModel);

			this.byId("attachDialog").destroyItems();
			this.byId("Attach_list").setModel(new JSONModel());
		},

		// enent handler for po input submit press in create invoice with po screen
		onInputChange: function(oEvent) {
			var sPOInput = oEvent.getSource().getValue().trim(); // Get and trim user input
			if (sPOInput === "") {
				MessageToast.show("Please enter a PO number.");
				return;
			}

			var multipo = [];
			multipo = sPOInput.split(",");

			// Fetch header data based on the input PO number
			this._fetchHeaderData(multipo, function() {
				// After fetching header data, fetch line items

				this._fetchLineItems(multipo, function() {
					// Additional actions if needed after fetching line items

					var aTable = this.byId("tblItemsPO").getItems();
					if (aTable.length > 0) {
						this.plant = aTable[0].getCells()[18].getText();
						aTable.forEach(function(oItem) {
							oItem.setSelected(false); // Select the item
						});
					}

				}.bind(this));
			}.bind(this));
		},

		//  fetching header data based on po number
		_fetchHeaderData: function(sPOInput, callback) {
			var that = this;
			// Define the filter based on the entered PO number
			var ebelnFilters = [];
			var headerFilter = [];
			sPOInput.forEach(function(oItem) {
				ebelnFilters.push(new Filter("Ebeln", FilterOperator.EQ, oItem));
			});

			headerFilter.push(new sap.ui.model.Filter(ebelnFilters, false));

			// Read header data
			this.getOwnerComponent().getModel().read("/MMHEADERSet", {
				filters: headerFilter,
				success: function(oData) {
					if (oData.results.length === 0) {
						MessageToast.show("PO number not found.");
						return;
					}

					var oHeaderData = oData.results[0]; // Assuming the header data is the first result
					that.ccfilter = oData.results[0].Bukrs;
					that.venfilter = oData.results[0].Lifnr;

					// Initialize the model if it's not defined
					var oModel = that.getView().getModel("resultModel");
					if (!oModel) {
						oModel = new sap.ui.model.json.JSONModel();
						that.getView().setModel(oModel, "resultModel");
					}
					that.pDialog.setModel(oModel, "resultModel");
					// Set the header data to the model
					oModel.setProperty("/Header", oHeaderData);
					// Call the callback function if provided
					if (typeof callback === "function") {
						callback();
					}
					BusyIndicator.hide();
				},
				error: function(error) {
					BusyIndicator.hide();
					var errMsg = "";
					try {
						errMsg = JSON.parse(error.responseText).error.message.value;
					} catch (e) {
						errMsg = error.responseText;
					}
					MessageToast.show("Please Check PO Number");
				}
			});
		},

		//  fetching item data based on po number
		_fetchLineItems: function(sPOInput, callback) {
			var that = this;

			var ebelnFilters = [];
			var headerFilter = [];
			sPOInput.forEach(function(oItem) {
				ebelnFilters.push(new Filter("Ebeln", FilterOperator.EQ, oItem));
			});

			headerFilter.push(new sap.ui.model.Filter(ebelnFilters, false));

			// Read the line items
			this.getOwnerComponent().getModel().read("/MMITEMSet", {
				filters: headerFilter,
				success: function(oData) {
					var aItems = [];
					if (oData.results.length === 0) {
						MessageToast.show("No line items found for the entered PO number.");
					} else {
						aItems = oData.results; // Array of line items
					}
					// Initialize the model if it's not defined
					var oModel = that.getView().getModel("resultModel");
					if (!oModel) {
						oModel = new sap.ui.model.json.JSONModel();
						that.getView().setModel(oModel, "resultModel");
					}

					// Set the line items in the model
					oModel.setProperty("/Items", aItems);

					// Call the callback function if provided
					if (typeof callback === "function") {
						callback();
					}
					BusyIndicator.hide();
				},
				error: function(error) {
					BusyIndicator.hide();
					var errMsg = "";
					try {
						errMsg = JSON.parse(error.responseText).error.message.value;
					} catch (e) {
						errMsg = error.responseText;
					}
					MessageToast.show("Error fetching line items: " + errMsg);
				}
			});
		},

		// function to open createwpo fragment for invoice without po and setting its model
		// opencreatewpo: function() {
		// 	this.createdDoc = "";
		// 	this._calculatedTotal = parseInt(0);
		// 	this.el = "";
		// 	var oView = this.getView();
		// 	createModel = new JSONModel();
		// 	if (!this.rDialog) {
		// 		this.rDialog = sap.ui.xmlfragment(oView.getId(), "invoice.ZInvoiceApp.view.createwpo", this);
		// 	}
		// 	this.rDialog.setModel(createModel);

		// 	this.rDialog.open();
		// 	oAttachModel = new JSONModel([]);
		// 	setTimeout(function() {
		// 		this.byId("Attach_list_wpo").setModel(oAttachModel);
		// 	}.bind(this), 1000);
		// },//jd code
		opencreatewpo: function() {
    this.createdDoc = "";
    this._calculatedTotal = parseInt(0);
    this.el = "";
    var oView = this.getView();
    createModel = new JSONModel();
    createModel.setData({
        Header: {
            GstInvNo: "",
            CommInvNo: "",
            Department: "",
            TaxStatus: "",
            ZTERM: "",
            PaymentDesc: "",
            GstNo: "",
            Msme: "",
            Advance: "",
            BUPLA: "",
            SECCODE: "",
            Name1: "",
            GstLocation: "",
            Bukrs: "",
            WERKS: "",
            ACC_NO: "",
            ACC_NAME: "",
            IFSC_CODE: ""
        },
        Items: []
    });
    
    if (!this.rDialog) {
        this.rDialog = sap.ui.xmlfragment(oView.getId(), "com.crossbilling.ZCross_Company_Billing.view.createwpo", this);
    }
    this.rDialog.setModel(createModel, "resultModel");

    this.rDialog.open();
    oAttachModel = new JSONModel([]);
    setTimeout(function() {
        this.byId("Attach_list_wpo").setModel(oAttachModel);
    }.bind(this), 1000);
},

		// function to close create fragment for invoice without po
		closepresswpo: function() {
			this.rDialog.close();
			// this.clearAllDatawpo();
			this.onGoPress();
		},

		// Clear screen for invoice without PO
		// clearAllDatawpo: function() {
		// 	this._calculatedTotal = 0;
		// 	this.createdDoc = "";
		// 	this.el = "";
		// 	// Clear individual input fields by setting them to empty strings
		// 	this.byId("txtInvvaluewpo").setValue(""); // Clear Total Invoice Value input
		// 	this.byId("txtTaxwpo").setValue(""); // Clear Total Tax Value input
		// 	this.byId("checkEL").setSelected(false);
		// 	this.byId("txtDeptwpo").setValue(""); // Clear Department/Purchase Group input
		// 	this.byId("txtTaxStatuswpo").setValue(""); // Clear Tax Status input
		// 	this.byId("txtunplannedwpo").setValue(""); // Clear Unplanned Delivery Cost input
		// 	this.byId("txtTermPaymentwpo").setValue(""); // Clear Payment Term input
		// 	this.byId("txtPaymentDescwpo").setValue(""); // Clear Payment Term input
		// 	this.byId("txtgstinvoicewpo").setValue(""); // Clear GST Invoice No input
		// 	this.byId("oinvoicedatewpo").setDateValue(null); // Clear GST Invoice Date
		// 	this.byId("txtcomminvoicewpo").setValue(""); // Clear Commercial Invoice No input
		// 	this.byId("ocomminvoicedatewpo").setDateValue(null); // Clear Commercial Invoice Date
		// 	this.byId("obusinessplacewpo").setValue(""); // Clear Business Place input
		// 	this.byId("oseccodewpo").setValue(""); // Clear Section Code input
		// 	this.byId("obasedatewpo").setDateValue(null); // Clear Baseline Date input
		// 	this.byId("txtgstnowpo").setValue(""); // Clear GST No input
		// 	this.byId("txtmsmewpo").setValue(""); // Clear MSME Confirmation input
		// 	this.byId("txtunadjustedwpo").setValue(""); // Clear Unadjusted Advance input
		// 	this.byId("oduedatewpo").setDateValue(null); // Clear Due Date
		// 	this.byId("txtcompanywpo").setValue("");
		// 	this.byId("txtPlantwpo").setValue("");
		// 	this.byId("txtsuppnamewpo").setValue("");
		// 	this.byId("txtsuppname1wpo").setValue("");
		// 	this.byId("txtgstlocwpo").setValue("");
		// 	this.byId("txtbankAcwpo").setValue("");
		// 	this.byId("txtbankAcwpo").setShowValueHelp(true);
		// 	this.byId("txtAcHoderwpo").setValue("");
		// 	this.byId("txtIfscwpo").setValue("");
		// 	this.byId("oRemarkswpo").setValue("");

		// 	this.byId("uploadbtnwpo").setEnabled(false);
		// 	this.byId("createbtnwpo").setEnabled(true);
		// 	this.byId("tblItems").removeSelections();
		// 	createModel = new sap.ui.model.json.JSONModel();
		// 	this.rDialog.setModel(createModel, "resultModel");
		// 	aModel = new JSONModel();
		// 	this.byId("comboApprover1wpo").setModel(aModel);
		// 	this.byId("comboApprover2wpo").setModel(aModel);
		// 	this.byId("comboApprover3wpo").setModel(aModel);

		// 	this.byId("attachDialogwpo").destroyItems();
		// 	this.byId("Attach_list_wpo").setModel(new JSONModel());
		// },//jd code commected by aparna

// Function to clear screen for invoice without PO added to aparna
clearAllDatawpo: function() {
    clearingInProgress = true;
    
    this._calculatedTotal = 0;
    this.createdDoc = "";
    this.el = "";
    
    // Clear individual input fields by setting them to empty strings
    this.byId("txtInvvaluewpo").setValue(""); // Clear Total Invoice Value input
    this.byId("txtTaxwpo").setValue(""); // Clear Total Tax Value input
    this.byId("checkEL").setSelected(false);
    this.byId("txtDeptwpo").setValue(""); // Clear Department/Purchase Group input
    this.byId("txtTaxStatuswpo").setValue(""); // Clear Tax Status input
    this.byId("txtunplannedwpo").setValue(""); // Clear Unplanned Delivery Cost input
    this.byId("txtTermPaymentwpo").setValue(""); // Clear Payment Term input
    this.byId("txtPaymentDescwpo").setValue(""); // Clear Payment Term input
    this.byId("txtgstinvoicewpo").setValue(""); // Clear GST Invoice No input
    this.byId("oinvoicedatewpo").setDateValue(null); // Clear GST Invoice Date
    this.byId("txtcomminvoicewpo").setValue(""); // Clear Commercial Invoice No input
    this.byId("ocomminvoicedatewpo").setDateValue(null); // Clear Commercial Invoice Date
    this.byId("obusinessplacewpo").setValue(""); // Clear Business Place input
    this.byId("oseccodewpo").setValue(""); // Clear Section Code input
    this.byId("obasedatewpo").setDateValue(null); // Clear Baseline Date input
    this.byId("txtgstnowpo").setValue(""); // Clear GST No input
    this.byId("txtmsmewpo").setValue(""); // Clear MSME Confirmation input
    this.byId("txtunadjustedwpo").setValue(""); // Clear Unadjusted Advance input
    this.byId("oduedatewpo").setDateValue(null); // Clear Due Date
    this.byId("txtcompanywpo").setValue("");
    this.byId("txtPlantwpo").setValue("");
    this.byId("txtsuppnamewpo").setValue("");
    this.byId("txtsuppname1wpo").setValue("");
    this.byId("txtgstlocwpo").setValue("");
    this.byId("txtbankAcwpo").setValue("");
    this.byId("txtbankAcwpo").setShowValueHelp(true);
    this.byId("txtAcHoderwpo").setValue("");
    this.byId("txtIfscwpo").setValue("");
    this.byId("oRemarkswpo").setValue("");

    this.byId("uploadbtnwpo").setEnabled(false);
    this.byId("createbtnwpo").setEnabled(true);
    this.byId("tblItems").removeSelections();
    
   
    createModel = new sap.ui.model.json.JSONModel();
    createModel.setData({
        Header: {}, 
        Items: []   
    });
    this.rDialog.setModel(createModel, "resultModel");
    
    
    var oTable = this.byId("tblItems");
    if (oTable) {
        oTable.removeAllItems();
    }
    
    // Clear approvers and attachments
    aModel = new JSONModel();
    this.byId("comboApprover1wpo").setModel(aModel);
    this.byId("comboApprover2wpo").setModel(aModel);
    this.byId("comboApprover3wpo").setModel(aModel);

    this.byId("attachDialogwpo").destroyItems();
    this.byId("Attach_list_wpo").setModel(new JSONModel());
    
    clearingInProgress = false;
},
		// event handler for EL checkbox selection for invoice without PO
		selectEL: function(oEvent) {
			if (poFlag === 4) {
				odataModel = this.getOwnerComponent().getModel("dpModel"); // OData model
			} else {
				odataModel = this.getOwnerComponent().getModel();
			}
			if (oEvent.getParameter("selected")) {
				this.el = "X";
			} else {
				this.el = "";
			}
			var plant;
			if (poFlag === 1) {
				plant = this.byId("txtPlantwpo").getValue();
			} else if (poFlag === 3 || poFlag === 5) {
				plant = sap.ui.getCore().byId("txtPlantchg").getValue();
			} else if (poFlag === 4) {
				plant = this.byId("inpPlant").getValue();
			}

			if (dpedit === 1) {
				plant = this.byId("inpPlantch").getValue();
			}
			if (parseInt(this._calculatedTotal) > 0) {
				var afilter = [];
				afilter = [new Filter("Werks", FilterOperator.EQ, plant)];
				if (this.el === "X") {
					afilter.push(new Filter("EL", FilterOperator.EQ, this.el));
				}
				if (poFlag === 4) {
					afilter.push(new Filter("TotalDownPay", FilterOperator.EQ, this._calculatedTotal));
				} else {
					afilter.push(new Filter("InvVal", FilterOperator.EQ, this._calculatedTotal));
				}
				this.fillApprover1(afilter, function() {
					MessageToast.show("Approvers retrieved");
				}.bind(this));
			}
		},

		// event handler to add rows on press event of 'Add item button for change invoice without PO screen
		_onAddchwpo: function(oEvent) {
			var len = sap.ui.getCore().byId("myTablechng").getItems().length;
			var newitem = len + 1;
			console.log(newitem + "," + this.plant);
			if (this.plant === "" || !this.plant) {
				MessageToast.show("Please select Plant before adding line item");
				return;
			}
			var item = new sap.m.ColumnListItem({
				cells: [
					new sap.m.Input({
						showValueHelp: true
					}).attachValueHelpRequest(this.onValueHelpRequestGlac, this).attachLiveChange(this.f4Edit, this),
					new sap.m.Input(),
					new sap.m.Input({
						showValueHelp: true
					}).attachValueHelpRequest(this.onValueHelpRequestCostCenter, this).attachLiveChange(this.f4Edit, this),
					new sap.m.Text(),
					new sap.m.Text(),
					new sap.m.Input({
						showValueHelp: true
					}).attachValueHelpRequest(this.onValueHelpRequestTaxCode, this).attachLiveChange(this.f4Edit, this),
					new sap.m.Text(),
					new sap.m.Input().attachLiveChange(this.changeRate, this),
					new sap.m.Text(),
					new sap.m.Input(),
					new sap.m.Input().attachLiveChange(this.changeRate, this),
					new sap.m.Input(),
					new sap.m.Input({
						editable: false
					}),
					new sap.m.Text(),
					new sap.m.Text(),
					new sap.m.Text(),
					new sap.m.Text(),
					new sap.m.Input({
						showValueHelp: true
					}).attachValueHelpRequest(this.onValueHelpRequestHsnCode, this).attachLiveChange(this.f4Edit, this),
					new sap.m.Text({
						text: this.plant
					}),
					new sap.m.Text({
						text: sap.ui.getCore().byId("docnodchng").getValue()
					}),
					new sap.m.Text({
						text: newitem
					}),
					new sap.m.Text()
				]
			});
			console.log(this.plant);
			sap.ui.getCore().byId("myTablechng").addItem(item);
			sap.ui.getCore().byId("btnUpdatechng").setEnabled(true);
			this.updateFlag = "";
		},

		// event handler to add rows on press event of Add Item button in the create Invoice without PO screen
		_onAdd: function(oEvent) {
			var item = new sap.m.ColumnListItem({
				cells: [
					new sap.m.Input({
						showValueHelp: true
					}).attachValueHelpRequest(this.onValueHelpRequestGlac, this).attachLiveChange(this.f4Edit, this),
					new sap.m.Input(),
					new sap.m.Input({
						showValueHelp: true
					}).attachValueHelpRequest(this.onValueHelpRequestCostCenter, this).attachLiveChange(this.f4Edit, this),
					new sap.m.Input(),
					new sap.m.Input(),
					new sap.m.Input({
						showValueHelp: true
					}).attachValueHelpRequest(this.onValueHelpRequestTaxCode, this).attachLiveChange(this.f4Edit, this),
					new sap.m.Input(),
					new sap.m.Input().attachLiveChange(this.changeRate, this),
					new sap.m.Input(),
					new sap.m.Input(),
					new sap.m.Input().attachLiveChange(this.changeRate, this),
					new sap.m.Input(),
					new sap.m.Input({
						editable: false
					}),
					new sap.m.Input(),
					new sap.m.Input(),
					new sap.m.Input(),
					new sap.m.Input(),

					new sap.m.Input({
						showValueHelp: true
					}).attachValueHelpRequest(this.onValueHelpRequestHsnCode, this).attachLiveChange(this.f4Edit, this),
					new sap.m.Input()
				]
			});
			this.byId("tblItems").addItem(item);
		},

		// event handler to handle rate change in without PO items table create and chnage screens
		changeRate: function(oEvent) {
			var rate = oEvent.getSource().getParent().getCells()[10].getValue();
			var qty = oEvent.getSource().getParent().getCells()[7].getValue();
			var value = (parseFloat(rate) * parseFloat(qty)).toFixed(2);
			oEvent.getSource().getParent().getCells()[12].setValue(value);
			if (poFlag === 3) {
				this.calculateTotalWithUnplannedCost();
			} else {
				this.recalculateTotal();
			}
		},

		// event handler for selection of create invoice row
		onRowSelect: function(oEvent) {
			var flag = "1";
			var tbl;
			if (!oEvent) {
				if (poFlag === 0) {

					tbl = this.byId("tblItemsPO");
				} else if (poFlag === 1) {
					tbl = this.byId("tblItems");
				}
			} else {
				tbl = oEvent.getSource();
			}
			if (tbl.getSelectedItems().length > 0) {

				var aSel = tbl.getSelectedItems();
				var count = 0;
				aSel.forEach(function(oItem) {
					var oContext = oItem.getBindingContext("resultModel");
					var oCells = oItem.getCells();
					count++;
					if (poFlag === 0 && oContext.getProperty("HsnSac") === "") {
						flag = "0";
						oItem.setSelected(false);

					} else if (poFlag === 1 && (!oCells[17].getValue() || !oCells[0].getValue() || this.glflag)) {
						flag = "0";
						oItem.setSelected(false);
					}

				}.bind(this));
				if (flag === "0") {
					if (this.glflag) {
						MessageToast.show("Enter WBS Element to proceed");
					} else {
						if (poFlag === 0) {
							MessageToast.show("Enter HSN Code to proceed");
						} else {
							MessageToast.show("Enter mandatory fields to proceed");
						}
					}
				} else {
					MessageToast.show("Total including unplanned delivery cost : " + this._calculatedTotal);
				}
			}
			this.recalculateTotal();
		},

		// function to recalculate total on selection of row in create invoice
		// recalculateTotal: function() {
		// 	var totalCalculated = 0;
		// 	var oTable;
		// 	var enteredUnplannedCost;
		// 	var totalTax = 0;
		// 	var totalRcm = 0;
		// 	if (poFlag === 0) {
		// 		oTable = this.byId("tblItemsPO");
		// 		enteredUnplannedCost = parseFloat(this.byId("txtunplanned").getValue()) || 0;

		// 	} else if (poFlag === 1) {
		// 		oTable = this.byId("tblItems");
		// 		enteredUnplannedCost = parseFloat(this.byId("txtunplannedwpo").getValue()) || 0;
		// 	}
		// 	var aSelectedItems = oTable.getSelectedItems();

		// 	// Loop through the selected rows and calculate the total
		// 	aSelectedItems.forEach(function(oItem) {
		// 		var oContext = oItem.getBindingContext("resultModel");
		// 		var rcmcode;
		// 		var rcmFlag = 0;
		// 		var oCells = oItem.getCells();
		// 		var gstPerc;
		// 		var amount, netamount;
		// 		var delCost = 0;
		// 		if (poFlag === 0) {
		// 			gstPerc = parseFloat(oContext.getProperty("GstPerc")) || 0;
		// 			amount = parseFloat(oContext.getProperty("Amount")) || 0;
		// 			delCost = parseFloat(oContext.getProperty("DELIVERY_COST")) || 0;
		// 			rcmcode = oContext.getProperty("TaxCode");
		// 		} else {
		// 			gstPerc = parseFloat(oCells[11].getValue()) || 0;
		// 			amount = parseFloat(oCells[12].getValue()) || 0;
		// 			rcmcode = oCells[5].getValue();
		// 		}
		// 		var tax1 = 0,
		// 			tax2 = 0;
		// 		// vlidation for rcm calculation as given by Rajeev Sir
		// 		if ((rcmcode === "R1") || (rcmcode === "R2") || (rcmcode === "R3") || (rcmcode === "R4") || (rcmcode === "R5") || (rcmcode ===
		// 				"R6") || (rcmcode === "R7") || (rcmcode === "R8") || (rcmcode === "RA") || (rcmcode === "RB") || (rcmcode === "RC") || (
		// 				rcmcode === "RD") || (rcmcode === "RE")) {
		// 			rcmFlag = 1;
		// 		}
		// 		if (!isNaN(gstPerc) && !isNaN(amount)) {
		// 			tax1 = gstPerc * amount / 100;
		// 			var calcValue = tax1 + amount + delCost;
		// 			totalCalculated += calcValue;
		// 			if (rcmFlag === 1) {
		// 				totalRcm = totalRcm + tax1;
		// 			}
		// 		}
		// 		var delTax = 0;
		// 		if (poFlag === 0) {
		// 			delTax = parseFloat(gstPerc * delCost / 100);
		// 				// console.log(delTax);
		// 			var newRate = parseFloat(oCells[19].getText()) || 0;
		// 			if (oCells[19].getText()=== "")
		// 			{
		// 				delTax = 0;
		// 			}
		// 			console.log(oCells[19].getText());
		// 				// console.log(!isNaN(newRate)+""+newRate);
						
		// 			if (!isNaN(newRate) && newRate !== 0) {
		// 			// if (!isNaN(newRate) ) {
		// 				delTax = parseFloat(newRate * delCost / 100);
		// 			}
		// 			 	if (!isNaN(newRate) && newRate !== 0) {
		// 					delTax = parseFloat(gstPerc * delCost / 100);
		// 			}
		// 				console.log(!isNaN(newRate)+""+delTax);
		// 		}
		// 		tax2 = delTax;
		// 		if (rcmFlag === 1) {
		// 			totalRcm = totalRcm + tax2;
		// 		}
		// 		totalTax = totalTax + tax1 + tax2;
		// 		totalCalculated += delTax;
		// 	});
		// 	// Add the unplanned delivery cost to the total
		// 	var calculatedTotal = totalCalculated + enteredUnplannedCost - totalRcm;
		// 	calculatedTotal = calculatedTotal.toFixed(2);
		// 	console.log("calc total : "+ calculatedTotal );
		// 	// Store the calculated total in a global variable to use in the post function
		// 	this._calculatedTotal = calculatedTotal;

		// 	var afilter;
		// 	// setting filters for without PO
		// 	if (poFlag === 1) {
		// 		this.byId("txtInvvaluewpo").setValue(calculatedTotal);
		// 		this.byId("txtTaxwpo").setValue(totalTax.toFixed(2));

		// 		afilter = [new Filter("InvVal", FilterOperator.EQ, calculatedTotal),
		// 			new Filter("Werks", FilterOperator.EQ, this.byId("txtPlantwpo").getValue())
		// 		];
		// 		if (this.el === "X") {
		// 			afilter.push(new Filter("EL", FilterOperator.EQ, this.el));
		// 		}

		// 	} else {
		// 		// setting filters for with PO
		// 		var poval = this.byId("pr").getValue();
		// 		var firstpo;
		// 		if (poval.includes(",")) {
		// 			firstpo = poval.substring(0, 10);
		// 		} else {
		// 			firstpo = poval;
		// 		}
		// 		this.byId("txtTax").setValue(totalTax.toFixed(2));
		// 		this.byId("txtInvvalue").setValue(calculatedTotal);
		// 		afilter = [new Filter("InvVal", FilterOperator.EQ, calculatedTotal),
		// 			new Filter("Werks", FilterOperator.EQ, this.plant),
		// 			new Filter("Ebeln", FilterOperator.EQ, firstpo)
		// 		];
		// 	}
		// 	// call function for filling approvers list
		// 	odataModel = this.getOwnerComponent().getModel();

		// 	this.fillApprover1(afilter, function() {

		// 	}.bind(this));
		// },
// 		recalculateTotal: function() {
// 			var totalCalculated = 0;
// 			var oTable;
// 			var enteredUnplannedCost;
// 			var totalTax = 0;
// 			var totalRcm = 0;
// 			if (poFlag === 0) {
// 				oTable = this.byId("tblItemsPO");
// 				enteredUnplannedCost = parseFloat(this.byId("txtunplanned").getValue()) || 0;

// 			} else if (poFlag === 1) {
// 				oTable = this.byId("tblItems");
// 				enteredUnplannedCost = parseFloat(this.byId("txtunplannedwpo").getValue()) || 0;
// 			}
// 			var aSelectedItems = oTable.getSelectedItems();

// 			// Loop through the selected rows and calculate the total
// 			aSelectedItems.forEach(function(oItem) {
// 				var oContext = oItem.getBindingContext("resultModel");
// 				var rcmcode;
// 				var rcmFlag = 0;
// 				var oCells = oItem.getCells();
// 				var gstPerc;
// 				var amount, netamount;
// 				var delCost = 0;
// 				if (poFlag === 0) {
// 					gstPerc = parseFloat(oContext.getProperty("GstPerc")) || 0;
// 					amount = parseFloat(oContext.getProperty("Amount")) || 0;
// 					delCost = parseFloat(oContext.getProperty("DELIVERY_COST")) || 0;
// 					rcmcode = oContext.getProperty("TaxCode");
// 				} else {
// 					gstPerc = parseFloat(oCells[11].getValue()) || 0;
// 					amount = parseFloat(oCells[12].getValue()) || 0;
// 					rcmcode = oCells[5].getValue();
// 				}
// 				var tax1 = 0,
// 					tax2 = 0;
// 				// vlidation for rcm calculation as given by Rajeev Sir
// 				if ((rcmcode === "R1") || (rcmcode === "R2") || (rcmcode === "R3") || (rcmcode === "R4") || (rcmcode === "R5") || (rcmcode ===
// 						"R6") || (rcmcode === "R7") || (rcmcode === "R8") || (rcmcode === "RA") || (rcmcode === "RB") || (rcmcode === "RC") || (
// 						rcmcode === "RD") || (rcmcode === "RE")) {
// 					rcmFlag = 1;
// 				}
// 				if (!isNaN(gstPerc) && !isNaN(amount)) {
// 					tax1 = gstPerc * amount / 100;
// 					var calcValue = tax1 + amount + delCost;
// 					totalCalculated += calcValue;
// 					if (rcmFlag === 1) {
// 						totalRcm = totalRcm + tax1;
// 					}
// 				}
// 				// var delTax = 0;
// 				// if (poFlag === 0) {
// 				// 	delTax = parseFloat(gstPerc * delCost / 100);
// 				// 		// console.log(delTax);
// 				// 	var newRate = parseFloat(oCells[19].getText()) || 0;
// 				// 	if (oCells[19].getText()=== "")
// 				// 	{
// 				// 		delTax = 0;
// 				// 	}
// 				// 	console.log(oCells[19].getText());
// 				// 		// console.log(!isNaN(newRate)+""+newRate);
						
// 				// 	if (!isNaN(newRate) && newRate !== 0) {
// 				// 	// if (!isNaN(newRate) ) {
// 				// 		delTax = parseFloat(newRate * delCost / 100);
// 				// 	}
// 				// 	 	if (!isNaN(newRate) && newRate !== 0) {
// 				// 			delTax = parseFloat(gstPerc * delCost / 100);
// 				// 	}
// 				// 		console.log(!isNaN(newRate)+""+delTax);
// 				// }
// // 				var delTax = 0;
// // if (poFlag === 0) {
// //     var newRate = parseFloat(oCells[19].getText()) || 0;
    
// //     // If newRate exists and is not 0, use it; otherwise use gstPerc
// //     if (!isNaN(newRate) && newRate !== 0) {
// //         delTax = parseFloat(newRate * delCost / 100);
// //     } else {
// //         delTax = parseFloat(gstPerc * delCost / 100);
// //     }
// // }
// var delTax = 0;
// if (poFlag === 0) {
//     var newRate = parseFloat(oCells[19].getText());

//     // If newRate is blank → use 0
//     if (isNaN(newRate) || newRate === 0) {
//         newRate = 0;
//     }

//     // final rule:
//     // If newRate available → use newRate
//     // If NOT → use gstPerc
//     var finalRate = (newRate !== 0) ? newRate : gstPerc;

//     delTax = parseFloat(finalRate * delCost / 100);
// }

// 				tax2 = delTax;
// 				if (rcmFlag === 1) {
// 					totalRcm = totalRcm + tax2;
// 				}
// 				totalTax = totalTax + tax1 + tax2;
// 				totalCalculated += delTax;
// 			});
// 			// Add the unplanned delivery cost to the total
// 			var calculatedTotal = totalCalculated + enteredUnplannedCost - totalRcm;
// 			calculatedTotal = calculatedTotal.toFixed(2);
// 			console.log("calc total : "+ calculatedTotal );
// 			// Store the calculated total in a global variable to use in the post function
// 			this._calculatedTotal = calculatedTotal;

// 			var afilter;
// 			// setting filters for without PO
// 			if (poFlag === 1) {
// 				this.byId("txtInvvaluewpo").setValue(calculatedTotal);
// 				this.byId("txtTaxwpo").setValue(totalTax.toFixed(2));

// 				afilter = [new Filter("InvVal", FilterOperator.EQ, calculatedTotal),
// 					new Filter("Werks", FilterOperator.EQ, this.byId("txtPlantwpo").getValue())
// 				];
// 				if (this.el === "X") {
// 					afilter.push(new Filter("EL", FilterOperator.EQ, this.el));
// 				}

// 			} else {
// 				// setting filters for with PO
// 				var poval = this.byId("pr").getValue();
// 				var firstpo;
// 				if (poval.includes(",")) {
// 					firstpo = poval.substring(0, 10);
// 				} else {
// 					firstpo = poval;
// 				}
// 				this.byId("txtTax").setValue(totalTax.toFixed(2));
// 				this.byId("txtInvvalue").setValue(calculatedTotal);
// 				afilter = [new Filter("InvVal", FilterOperator.EQ, calculatedTotal),
// 					new Filter("Werks", FilterOperator.EQ, this.plant),
// 					new Filter("Ebeln", FilterOperator.EQ, firstpo)
// 				];
// 			}
// 			// call function for filling approvers list
// 			odataModel = this.getOwnerComponent().getModel();

// 			this.fillApprover1(afilter, function() {

// 			}.bind(this));
// 		},

recalculateTotal: function() {
    var totalCalculated = 0;
    var oTable;
    var enteredUnplannedCost;
    var totalTax = 0;
    var totalRcm = 0;
    
    if (poFlag === 0) {
        oTable = this.byId("tblItemsPO");
        enteredUnplannedCost = parseFloat(this.byId("txtunplanned").getValue()) || 0;
    } else if (poFlag === 1) {
        oTable = this.byId("tblItems");
        enteredUnplannedCost = parseFloat(this.byId("txtunplannedwpo").getValue()) || 0;
    }
    
    var aSelectedItems = oTable.getSelectedItems();

    aSelectedItems.forEach(function(oItem) {
        var oContext = oItem.getBindingContext("resultModel");
        var rcmcode;
        var rcmFlag = 0;
        var oCells = oItem.getCells();
        var gstPerc;
        var amount;
        var delCost = 0;
        
        if (poFlag === 0) {
            gstPerc = parseFloat(oContext.getProperty("GstPerc")) || 0;
            amount = parseFloat(oContext.getProperty("Amount")) || 0;
            delCost = parseFloat(oContext.getProperty("DELIVERY_COST")) || 0;
            rcmcode = oContext.getProperty("TaxCode");
        } else {
            gstPerc = parseFloat(oCells[11].getValue()) || 0;
            amount = parseFloat(oCells[12].getValue()) || 0;
            rcmcode = oCells[5].getValue();
        }
        
        var tax1 = 0;
        var tax2 = 0;
        
        // RCM validation
        if ((rcmcode === "R1") || (rcmcode === "R2") || (rcmcode === "R3") || 
            (rcmcode === "R4") || (rcmcode === "R5") || (rcmcode === "R6") || 
            (rcmcode === "R7") || (rcmcode === "R8") || (rcmcode === "RA") || 
            (rcmcode === "RB") || (rcmcode === "RC") || (rcmcode === "RD") || 
            (rcmcode === "RE")) {
            rcmFlag = 1;
        }
        
        // Calculate item tax
        if (!isNaN(gstPerc) && !isNaN(amount)) {
            tax1 = gstPerc * amount / 100;
            var calcValue = tax1 + amount + delCost;
            totalCalculated += calcValue;
            if (rcmFlag === 1) {
                totalRcm = totalRcm + tax1;
            }
        }

        // ✅ DELIVERY TAX CALCULATION - FINAL LOGIC
        var delTax = 0;
        if (poFlag === 0) {
            var newRateText = oCells[19].getText(); // Get as string first
            
            var finalRate;
            
            // Check if delivery tax code was selected or not
            if (newRateText === "" || newRateText === null || newRateText === undefined) {
                // No tax code selected for delivery → Use main item GST%
                finalRate = gstPerc;
            } else {
                // Tax code selected (could be 0, 12, 18, etc.) → Use that rate
                finalRate = parseFloat(newRateText);
                if (isNaN(finalRate)) {
                    finalRate = 0;
                }
            }

            delTax = parseFloat((finalRate * delCost) / 100);
        }

        tax2 = delTax;
        if (rcmFlag === 1) {
            totalRcm = totalRcm + tax2;
        }
        totalTax = totalTax + tax1 + tax2;
        totalCalculated += delTax;
    }.bind(this));

    // Add unplanned cost and subtract RCM
    var calculatedTotal = totalCalculated + enteredUnplannedCost - totalRcm;
    calculatedTotal = calculatedTotal.toFixed(2);
    
    this._calculatedTotal = calculatedTotal;

    var afilter;
    
    if (poFlag === 1) {
        this.byId("txtInvvaluewpo").setValue(calculatedTotal);
        this.byId("txtTaxwpo").setValue(totalTax.toFixed(2));

        afilter = [
            new Filter("InvVal", FilterOperator.EQ, calculatedTotal),
            new Filter("Werks", FilterOperator.EQ, this.byId("txtPlantwpo").getValue())
        ];
        if (this.el === "X") {
            afilter.push(new Filter("EL", FilterOperator.EQ, this.el));
        }
    } else {
        var poval = this.byId("pr").getValue();
        var firstpo;
        if (poval.includes(",")) {
            firstpo = poval.substring(0, 10);
        } else {
            firstpo = poval;
        }
        this.byId("txtTax").setValue(totalTax.toFixed(2));
        this.byId("txtInvvalue").setValue(calculatedTotal);
        
        afilter = [
            new Filter("InvVal", FilterOperator.EQ, calculatedTotal),
            new Filter("Werks", FilterOperator.EQ, this.plant),
            new Filter("Ebeln", FilterOperator.EQ, firstpo)
        ];
    }
    
    odataModel = this.getOwnerComponent().getModel();
    this.fillApprover1(afilter, function() {}.bind(this));
},

		// function to selet all items in create invoice screen
		checkAll: function(oEvent) {
			var oTable;
			if (poFlag === 0) {
				oTable = this.byId("tblItemsPO");
			} else if (poFlag === 1) {
				oTable = this.byId("tblItems");
			}
			var aItems = oTable.getItems(); // Get all rows in the table

			// Loop through each row to select it
			aItems.forEach(function(oItem) {
				oItem.setSelected(true); // Select the item
			});
			this.onRowSelect();
		},

		// function to unselet all items in create invoice screen
		HandleDeselect: function(oEvent) {
			var oTable;
			if (poFlag === 0) {
				oTable = this.byId("tblItemsPO");
			} else {
				oTable = this.byId("tblItems");
			}
			if (!oTable) {
				sap.m.MessageToast.show("Table not found."); // Show error if table is not found
				return;
			}

			var aItems = oTable.getItems(); // Get all rows in the table
			if (aItems.length > 0) {
				aItems.forEach(function(oItem) {
					oItem.setSelected(false); // Deselect the item
				});
			} else {
				sap.m.MessageToast.show("No items found to deselect."); // Notify if no items to deselect
				return;
			}
			this.onRowSelect();
		},

		onQuantityChange: function(oEvent) {
			// Get the input value from the event
			var inputValue = oEvent.getParameter("value");
			var context = oEvent.getSource().getBindingContext("resultModel");

			// Get the RecQty value from the model
			var recQty = context.getProperty("RecQty");

			// Parse the input and RecQty to float for comparison
			var inputNumber = parseFloat(inputValue);
			var recQtyNumber = parseFloat(recQty);

			// Validate the input against RecQty
			if (inputNumber > recQtyNumber) {
				MessageToast.show("Input cannot be more than the available quantity: " + recQty);
				oEvent.getSource().setValue("");
			}
		},

		// function to validate GST
		validateGST: function() {
			var oView = this.getView();
			var sGSTInput;
			if (poFlag === 0) {
				sGSTInput = oView.byId("txtgstno").getValue().trim();

				// Get the entered GST number
				// Step 1: Check if GST input is empty
				if (sGSTInput === "") {
					sap.m.MessageToast.show("GST number is empty. Proceeding without GST validation.");
					return true; // Allow posting if GST is blank
				}

				// Step 2: Retrieve GST number from the backend (assumed to be in the model)
				var oModel = oView.getModel("resultModel");
				var sBackendGSTNo = oModel ? oModel.getProperty("/Header/GstNo") : null;

				// If backend GST is not available or null, show an error
				if (!sBackendGSTNo) {
					sap.m.MessageToast.show("No GST number found in the backend.");
					return false; // Prevent posting if backend GST is not found
				}

				// Step 3: Compare the backend GST number with the entered GST number
				if (sBackendGSTNo !== sGSTInput) {
					sap.m.MessageToast.show("The entered GST number is incorrect. Please check again.");
					return false; // Prevent posting if GST numbers don't match
				}

				// GST validation successful
				sap.m.MessageToast.show("GST number validated successfully.");
			}
			return true;
		},

		// function to vall valedate gst function
		onGSTInputChange: function(oEvent) {
			this.validateGST(); // Call the validation function
		},

		// function called to validate data for create invoice with PO screen before posting
		onValidate: function() {
			var frag = this.pDialog;
			var isValid = true; // Initialize a flag for overall validation

			if (frag) {
				// if (this.byId("comboApprover3").getItems().length > 0 && !this.byId("comboApprover3").getSelectedKey()) {
				// 	isValid = false;
				// }
				console.log(this.byId("comboApprover3").getItems().length + this.byId("comboApprover3").getSelectedKey());

				if (this.byId("comboApprover3").getItems().length === 0) {} else {

					if (!this.byId("comboApprover3").getSelectedKey()) {
						isValid = false;
					}
				}
				if (!this.byId("txtgstinvoice").getValue() || !this.byId("oinvoicedate").getValue() ||
					!this.byId("txtcomminvoice").getValue() || !this.byId("ocomminvoicedate").getValue() ||
					!this.byId("obusinessplace").getValue() || !this.byId("oseccode").getValue() ||
					!this.byId("obasedate").getValue() || !this.byId("txtgstno").getValue() || !this.byId("txtbankAc").getValue() ||
					!this.byId("comboApprover1").getSelectedKey() || !this.byId("comboApprover2").getSelectedKey()) {
					isValid = false;
				}
				if (!isValid) {
					sap.m.MessageToast.show("Please fill in all mandatory fields.");
				}

				// Return the overall validation result
				return isValid ? 1 : 0;
			}
		},

		// function called to validate data for create invoice without PO screen before posting
		onValidatewpo: function() {
			var frag = this.rDialog;
			var isValid = true; // Initialize a flag for overall validation

			if (frag) {
				// mandatory  value validations

				// if (this.byId("comboApprover3wpo").getItems().length > 0 && !this.byId("comboApprover3wpo").getSelectedKey()) {
				// 	isValid = false;

				// }
				console.log(this.byId("comboApprover2wpo").getItems().length + this.byId("comboApprover2wpo").getSelectedKey());
				console.log(this.byId("comboApprover3wpo").getItems().length + this.byId("comboApprover3wpo").getSelectedKey());

				if (this.byId("comboApprover3wpo").getItems().length === 0) {} else {

					if (!this.byId("comboApprover3wpo").getSelectedKey()) {
						isValid = false;
					}
				}
				if (!this.byId("txtgstinvoicewpo").getValue() || !this.byId("oinvoicedatewpo").getValue() ||
					!this.byId("txtcomminvoicewpo").getValue() || !this.byId("ocomminvoicedatewpo").getValue() ||
					!this.byId("obusinessplacewpo").getValue() || !this.byId("oseccodewpo").getValue() || !this.byId("txtsuppnamewpo").getValue() ||
					!this.byId("obasedatewpo").getValue() || !this.byId("txtPlantwpo").getValue() || !this.byId("txtbankAcwpo").getValue() ||
					!this.byId("comboApprover1wpo").getSelectedKey() || !this.byId("comboApprover2wpo").getSelectedKey()) {
					isValid = false;
				}
				if (!isValid) {
					sap.m.MessageToast.show("Please fill in all mandatory fields.");
				}

				var oTable;
				oTable = this.byId("tblItems");
				var aItems = oTable.getSelectedItems();
				aItems.forEach(function(item) {
					var inputField = item.getCells()[7];
					var value = inputField.getValue();

					if (!value || parseFloat(value) <= 0) {
						sap.m.MessageToast.show("Received Quantity cannot be blank and should be greater than 0.");
						isValid = false;
					}
				});
				// Return the overall validation result
				return isValid ? 1 : 0;
			}
		},

		// validate invoice amount for create screen
		onValidateInvoice1: function(oEvent) {
			if (poFlag === 0) {
				var newVal = this.byId("txtInvvalue").getValue();
			} else if (poFlag === 1) {
				newVal = this.byId("txtInvvaluewpo").getValue();
			}

			// Check if the source is a valid input field and can return a value
			newVal = parseFloat(newVal) || 0;

			// Assuming _calculatedTotal is already defined somewhere in your code
			if (newVal > parseFloat(this._calculatedTotal)) {
				sap.m.MessageToast.show("Invoice value should not be more than calculated total.");
			} else {
				sap.m.MessageToast.show("Invoice value is valid.");
			}
		},

		// event handler to post data for create invoice with and without PO
		onPostData: function(oEvent) {
			var invoiceDate, commInvoiceDate, baseDate, dueDate;
			var lifnr, name1, gstloc, gstno, msme, advance, bukrs, name2, dept, txstat, gstinvno,
				cominvno, bupla, zterm, delcost, secode, invval, enteredInvoiceValue, remText;
			var werksouter, ACC_NO, ACC_NAME, IFSC_CODE, totTax = "0.00";
			var validFlag;
			// calling validation functions
			if (poFlag === 0) {
				validFlag = this.onValidate();
			} else if (poFlag === 1) {
				validFlag = this.onValidatewpo();
			}

			// Check if validation passed
			if (!validFlag) {
				return; // Stop further processing if validation fails
			}

			this.onValidateInvoice1();
			var isGSTValid = this.validateGST(); // Call the validation function

			// If GST validation fails, stop the posting
			if (!isGSTValid) {
				return; // Exit the function if GST is invalid
			}

			var ebeln = "",
				el = "",
				multipo = "",
				app1 = "",
				app2 = "",
				app3 = "";

			// fetching data from create screen
			if (poFlag === 0) { // with po 

				if (this.byId("pr").getValue().includes(",")) {
					multipo = this.byId("pr").getValue();
				} else {
					ebeln = this.byId("pr").getValue();
				}
				remText = this.byId("oRemarks").getValue();
				app1 = this.byId("comboApprover1").getSelectedKey();
				app2 = this.byId("comboApprover2").getSelectedKey();
				app3 = this.byId("comboApprover3").getSelectedKey();
				lifnr = this.byId("txtsuppname1").getValue();
				name1 = this.byId("txtsuppname").getValue();
				gstloc = this.byId("txtgstloc").getValue();
				gstno = this.byId("txtgstno").getValue();
				msme = this.byId("txtmsme").getValue();
				advance = this.byId("txtunadjusted").getValue() || "0.00";
				bukrs = this.byId("txtcompcode").getValue();
				name2 = this.byId("txtcompany").getValue();
				dept = this.byId("txtDept").getValue();
				txstat = this.byId("txtTaxStatus").getValue();
				gstinvno = this.byId("txtgstinvoice").getValue();
				invoiceDate = this.byId("oinvoicedate").getValue();
				cominvno = this.byId("txtcomminvoice").getValue();
				commInvoiceDate = this.byId("ocomminvoicedate").getValue();
				bupla = this.byId("obusinessplace").getValue();
				zterm = this.byId("txtTermPayment").getValue();
				baseDate = this.byId("obasedate").getValue();
				delcost = this.byId("txtunplanned").getValue() || "0.00";
				dueDate = this.byId("oduedate").getValue();
				secode = this.byId("oseccode").getValue();
				invval = this.byId("txtInvvalue").getValue();
				totTax = this.byId("txtTax").getValue() || "0.00";
				ACC_NO = this.byId("txtbankAc").getValue();
				ACC_NAME = this.byId("txtAcHoder").getValue();
				IFSC_CODE = this.byId("txtIfsc").getValue();

			} else if (poFlag === 1) { //without po
				ebeln = "";
				el = this.el;
				remText = this.byId("oRemarkswpo").getValue();
				app1 = this.byId("comboApprover1wpo").getSelectedKey();
				app2 = this.byId("comboApprover2wpo").getSelectedKey();
				app3 = this.byId("comboApprover3wpo").getSelectedKey();
				lifnr = this.byId("txtsuppname1wpo").getValue();
				name1 = this.byId("txtsuppnamewpo").getValue();
				gstloc = this.byId("txtgstlocwpo").getValue();
				gstno = this.byId("txtgstnowpo").getValue();
				msme = this.byId("txtmsmewpo").getValue();
				advance = this.byId("txtunadjustedwpo").getValue() || "0.00";
				name2 = this.byId("txtcompcodewpo").getValue();
				bukrs = this.byId("txtcompanywpo").getValue();
				dept = this.byId("txtDeptwpo").getValue();
				dept = this.deptName;
				txstat = this.byId("txtTaxStatuswpo").getValue();
				gstinvno = this.byId("txtgstinvoicewpo").getValue();
				invoiceDate = this.byId("oinvoicedatewpo").getValue();
				cominvno = this.byId("txtcomminvoicewpo").getValue();
				commInvoiceDate = this.byId("ocomminvoicedatewpo").getValue();
				bupla = this.byId("obusinessplacewpo").getValue();
				zterm = this.byId("txtTermPaymentwpo").getValue();
				baseDate = this.byId("obasedatewpo").getValue();
				delcost = this.byId("txtunplannedwpo").getValue() || "0.00";
				dueDate = this.byId("oduedatewpo").getValue();
				secode = this.byId("oseccodewpo").getValue();
				invval = this.byId("txtInvvaluewpo").getValue();
				totTax = this.byId("txtTaxwpo").getValue() || "0.00";
				werksouter = this.byId("txtPlantwpo").getValue();
				ACC_NO = this.byId("txtbankAcwpo").getValue();
				ACC_NAME = this.byId("txtAcHoderwpo").getValue();
				IFSC_CODE = this.byId("txtIfscwpo").getValue();
			}

			if (parseInt(invval) <= 0) {
				MessageBox.show("Invalid invoice Amount : " + invval + " Please check");
				return;
			}

			// Retrieve date values and format them
			if (invoiceDate) {
				invoiceDate = invoiceDate.substr(0, 4) + "-" + invoiceDate.substr(4, 2) + "-" + invoiceDate.substr(6, 2);
			}
			if (commInvoiceDate) {
				commInvoiceDate = commInvoiceDate.substr(0, 4) + "-" + commInvoiceDate.substr(4, 2) + "-" + commInvoiceDate.substr(6, 2);
			}
			if (baseDate) {
				baseDate = baseDate.substr(0, 4) + "-" + baseDate.substr(4, 2) + "-" + baseDate.substr(6, 2);
			}
			enteredInvoiceValue = parseFloat(invval) || 0;

			// Set the desired precision
			var precision = 4; // Adjust this value as needed
			var roundedEnteredValue = Math.round(enteredInvoiceValue * Math.pow(10, precision)) / Math.pow(10, precision);
			var roundedCalculatedTotal = Math.round(this._calculatedTotal * Math.pow(10, precision)) / Math.pow(10, precision);

			// Compare entered invoice value with the calculated total
			if (roundedEnteredValue < roundedCalculatedTotal) {
				MessageToast.show("Entered Invoice Value does not match the calculated total. Please correct it before posting.");
				return; // Prevent submission if values do not match
			}

			// Construct header object for payload
			var oHeader = {
				"EL": el,
				"Belnr": "",
				"Ebeln": ebeln,
				"Multiple_Po": multipo,
				"Lifnr": lifnr,
				"Name1": name1,
				"GstLocation": gstloc,
				"GstNo": gstno,
				"Msme": msme,
				"Advance": advance,
				"Bukrs": bukrs,
				"Name2": name2,
				"Department": dept,
				"DepartmentDesc": "",
				"TaxStatus": txstat,
				"Credit": "",
				"GstInvNo": gstinvno,
				"GstInvDate": invoiceDate,
				"CommInvNo": cominvno,
				"CommInvDate": commInvoiceDate,
				"BUPLA": bupla,
				"ZTERM": zterm,
				"BDATE": baseDate,
				"DelCost": delcost,
				"DueDate": dueDate,
				"SECCODE": secode,
				"InvVal": invval,
				"App1": app1,
				"App2": app2,
				"App3": app3,
				"Long_Text": remText,
				"Action": "",
				"ACC_NO": ACC_NO,
				"ACC_NAME": ACC_NAME,
				"IFSC_CODE": IFSC_CODE,
				"TOTAL_TAX": totTax,
				"HeaderToItem": [] // Initialize line items array
			};

			// Fetch selected line items
			var oTable;
			if (poFlag === 0) {
				oTable = this.byId("tblItemsPO");
			} else if (poFlag === 1) {
				oTable = this.byId("tblItems");
			}
			var aSelectedItems = oTable.getSelectedItems();
			if (aSelectedItems.length === 0) {
				MessageBox.error("Please select at least one line item.");
				return;
			}

			// fetch data from each line item
			aSelectedItems.forEach(function(oItem) {
				var oCells = oItem.getCells();

				var ebeln2, poitem, gsrn, matnr, name3, cc, recqty, desc, qty, balqty, unit, rate, gstperc, amt, werks;
				var taxcd, wbs, DELIVERY_COST = "0.00",
					DEL_TAX_CODE = "";
				if (poFlag === 0) { // for with PO screen
					ebeln2 = oCells[3].getText();
					poitem = oCells[4].getText();
					gsrn = oCells[0].getText();
					matnr = oCells[15].getText();
					name3 = oCells[1].getText();
					cc = oCells[16].getText();
					wbs = oCells[20].getText();
					desc = oCells[2].getText();
					qty = oCells[6].getText();
					recqty = oCells[7].getText();
					balqty = oCells[8].getText();
					unit = oCells[9].getText();
					rate = oCells[10].getText();
					gstperc = oCells[11].getText() || "0.00";
					amt = oCells[12].getText();
					werks = oCells[18].getText();
					taxcd = oCells[5].getText();
					DELIVERY_COST = oCells[13].getText() || "0.00";
					DEL_TAX_CODE = oCells[14].getValue();
				} else if (poFlag === 1) { // for without po screen
					ebeln2 = "";
					poitem = "";
					gsrn = oCells[0].getValue();
					matnr = "";
					name3 = oCells[1].getValue();
					wbs = oCells[2].getValue();
					cc = "";
					desc = "";
					qty = "0.00";
					recqty = oCells[7].getValue();
					balqty = "0.00";
					unit = oCells[9].getValue();
					rate = oCells[10].getValue();
					gstperc = oCells[11].getValue() || "0.00";
					amt = oCells[12].getValue();
					werks = werksouter;
					taxcd = oCells[5].getValue();
				}
				// Populate the items for the header object created above on line no 3399
				oHeader.HeaderToItem.push({
					"Belnr": "",
					"Ebeln": ebeln2,
					"PoItem": poitem,
					"GrnSrn": gsrn,
					"Matnr": matnr,
					"Name3": name3,
					"CostCenter": cc,
					"WBS_ELEMENT": wbs,
					"Description": desc,
					"Quantity": qty,
					"RecQty": recqty,
					"BalQty": balqty,
					"Unit": unit,
					"Rate": rate,
					"GstPerc": gstperc,
					"Amount": amt,
					"TaxCode": taxcd,
					"HsnSac": oCells[17].getValue(),
					"Werks": werks,
					"DELIVERY_COST": DELIVERY_COST,
					"DEL_TAX_CODE": DEL_TAX_CODE
				});
			});

			// Post call to insert data
			var oModel = this.getOwnerComponent().getModel();
			BusyIndicator.show(0);
			oModel.create("/MMHEADERSet", oHeader, {
				success: function(oResponse) {
					BusyIndicator.hide();
					this.createdDoc = oResponse.Belnr;
					MessageBox.show("Data posted successfully! Doc No : " + oResponse.Belnr);
			 // ✅ ONLY FOR WITHOUT PO (poFlag = 1) - Post Sales Details
            if (poFlag === 1) {
                this.postSalesDetails(oResponse.Belnr);
            }
   
					if (poFlag === 0) {
						this.byId("uploadbtn").setEnabled(true);
						this.byId("createbtn").setEnabled(false);
					} else {
						this.byId("uploadbtnwpo").setEnabled(true);
						this.byId("createbtnwpo").setEnabled(false);
					}
			}.bind(this),
				error: function(oError) {
					BusyIndicator.hide();
					var errMsg = "";
					try {
						errMsg = JSON.parse(oError.responseText).error.message.value;
					} catch (e) {
						errMsg = oError.responseText;
					}
					MessageBox.error("Error posting data: " + errMsg);
				}.bind(this)
			});
		},
	


// Cross Billing Without PO SALES Details 

postSalesDetails: function(expenseDocNo) {
    
    var oHeaderTable = this.byId("tblSalesTableWPo");
    var oLineTable = this.byId("tblSalesTableWpo");
    
    if (!oHeaderTable || !oLineTable) {
        console.log("Sales tables not available in current context");
        return;
    }
    
    // Get data from Table 1 (Header)
    var aHeaderItems = oHeaderTable.getItems();
    if (aHeaderItems.length === 0) {
        sap.m.MessageToast.show("Please add header data in Sales Table 1");
        return;
    }
    
    // Get data from Table 2 (Line Items)
    var aLineItems = oLineTable.getItems();
    if (aLineItems.length === 0) {
        sap.m.MessageToast.show("Please add line items in Sales Table 2");
        return;
    }
    
    // Prepare Sales OData Model
    var sSalesServiceUrl = "/sap/opu/odata/sap/ZFI_SALES_INVOICE_SRV/";
    var oSalesModel = new sap.ui.model.odata.v2.ODataModel(sSalesServiceUrl);
    
    
    var aSalesData = [];
    
    // Get corresponding header (first header for all lines)
    var oHeaderItem = aHeaderItems[0];
    var aHeaderCells = oHeaderItem.getCells();
    
    
    aLineItems.forEach(function(oLineItem, i) {
        var aLineCells = oLineItem.getCells();
        
        
        var remarksText = "Exp:" + expenseDocNo;
        if (remarksText.length > 50) {
            remarksText = remarksText.substring(0, 50);
        }
        
        
        var oLineData = {
            Req_Id: expenseDocNo,
            Line_Item: ("000" + ((i + 1) * 10)).slice(-5), // 00010, 00020, 00030...
            Cross_Charge: aHeaderCells[0].getSelectedKey() || "X",
            Bukrs: aHeaderCells[1].getValue() || "",
            Bupla: aHeaderCells[2].getValue() || "",
            Seccode: aHeaderCells[3].getValue() || "",
            Kunnr: aHeaderCells[4].getValue() || "",
            Reference: expenseDocNo,
            Werks: aHeaderCells[5].getValue() || "",
            Exp_Gl_Acc: aLineCells[0].getValue() || "",
            Wbs_Element: aHeaderCells[6].getValue() || "",
            Tax_Code: aLineCells[2].getValue() || "",
            Rec_Qty: aLineCells[3].getValue() || "0",
            Unit: aLineCells[4].getValue() || "",
            Rate: aLineCells[5].getValue() || "0",
            Gst_Perc: aLineCells[6].getValue() || "0",
            Amount: aLineCells[7].getValue() || "0",
            Total_Inv_Val: aLineCells[9].getValue() || "0",
            Total_Tax: aLineCells[8].getValue() || "0",
            Hsn_Sac: aHeaderCells[7].getValue() || "",
            Sale_Gl_Acc: aLineCells[10].getValue() || "",
            Sale_Tax_Code: aLineCells[12].getValue() || "",
            Prctr: aLineCells[13].getValue() || "",
            Sale_App1: aHeaderCells[8].getValue() || "",
            Sale_App2: aHeaderCells[9].getValue() || "",
            Sale_App3: aHeaderCells[10].getValue() || "",
            Sales_Init: aHeaderCells[11].getValue() || "",
            Created_On: new Date().toLocaleDateString("en-GB").replace(/\//g, "."),
            Remarks: remarksText,
            Zcomment: "",
            S_Invoice: "",
            Sinvoice_Year: "",
            E_App1: aHeaderCells[12].getValue() || "",
            E_App2: aHeaderCells[13].getValue() || "",
            E_App3: aHeaderCells[14].getValue() || "",
            Jv_Post_Flag: ""
        };
        
        
        aSalesData.push(oLineData);
    }.bind(this));
    
    
    var oPayload = {
        Sales_Data: aSalesData
    };
    
   
    console.log("=== COMPLETE SALES PAYLOAD ===");
    console.log(JSON.stringify(oPayload, null, 2));
    console.log("Total line items:", aSalesData.length);
    
    // Show busy indicator
    sap.ui.core.BusyIndicator.show(0);
    
   
    oSalesModel.create("/Sales_DetailsSet", oPayload, {
        success: function(oData) {
            sap.ui.core.BusyIndicator.hide();
            console.log("✓ Sales data posted successfully:", oData);
            
            sap.m.MessageBox.success(
                "All " + aSalesData.length + " sales line(s) posted successfully for expense: " + expenseDocNo,
                {
                    title: "Sales Data Posted"
                }
            );
        },
        error: function(oError) {
            sap.ui.core.BusyIndicator.hide();
            console.error("✗ Error posting sales data:", oError);
            console.error("Full error response:", oError.responseText);
            
            // Extract error message
            var errMsg = "Failed to post sales data:\n";
            try {
                var errorObj = JSON.parse(oError.responseText);
                errMsg += errorObj.error.message.value;
            } catch (e) {
                errMsg += oError.message || "Unknown error";
            }
            
            sap.m.MessageBox.error(errMsg, {
                title: "Sales Data Posting Failed",
                details: oError.responseText
            });
        }
    });
    
    sap.m.MessageToast.show("Sales data posting initiated for expense: " + expenseDocNo);
},





		///////////////////////////////////////// CHANGE SCREEN ///////////////////////////////////////

		// function calling recalulation function of invoice amount in creation screen 
		onUnplannedCostChange: function(oEvent) {
			this.recalculateTotal(); // Recalculate total when unplanned cost is changed
		},

		// function calling recalulation function of invoice amount in change screen 
		onUnplannedCostChange1: function(oEvent) {
			// Use oEvent.getSource() to get the current input field
			this._unplannedCostValue = parseFloat(oEvent.getSource().getValue()) || 0; // Get and store the new value
			this.calculateTotalWithUnplannedCost(); // Recalculate total when unplanned cost is changed
		},

		// function called for line item selection in change screen
		onSelectionChange: function(oEvent) {
			var flag2 = "1";
			this.calculateTotalWithUnplannedCost(); // Recalculate total when selection changes
			if (flag2 === "1") {
				sap.m.MessageToast.show("Total including unplanned delivery cost: " + this._calculatedTotal.toFixed(2));
			}
		},

		// function called to validate data for change invoice with and without PO screeens before posting
		onValidate1: function() {
			var frag = this.qDialog;
			var isValid = true; // Initialize a flag for overall validation

			if (frag) {
				// mandatory validations for credit note
				if (this.doctype === "KG") {
					if (!sap.ui.getCore().byId("txtgstinvoicechng").getValue() || !sap.ui.getCore().byId("oinvoicedatechng").getValue() ||
						!sap.ui.getCore().byId("obusinessplacechng").getValue() || !sap.ui.getCore().byId("oseccodechng").getValue() ||
						!sap.ui.getCore().byId("txtcompcodechng").getValue() || !sap.ui.getCore().byId("txtPlantchg").getValue() ||
						!sap.ui.getCore().byId("txtsuppnamechng").getValue() ||
						!sap.ui.getCore().byId("comboApprover1chng").getSelectedKey() || !sap.ui.getCore().byId("comboApprover2chng").getSelectedKey()
					) {
						isValid = false;
					}
				} // mandatory validations for invoice 
				else if (!sap.ui.getCore().byId("txtgstinvoicechng").getValue() || !sap.ui.getCore().byId("oinvoicedatechng").getValue() ||
					!sap.ui.getCore().byId("txtcomminvoicechng").getValue() || !sap.ui.getCore().byId("ocomminvoicedatchng").getValue() ||
					!sap.ui.getCore().byId("obusinessplacechng").getValue() || !sap.ui.getCore().byId("oseccodechng").getValue() ||
					!sap.ui.getCore().byId("obasedatechng").getValue() ||
					!sap.ui.getCore().byId("txtcompcodechng").getValue() || !sap.ui.getCore().byId("txtPlantchg").getValue() ||
					!sap.ui.getCore().byId("txtsuppnamechng").getValue())

				{
					sap.m.MessageToast.show("Please fill in all mandatory fields.");
					isValid = false;
				}
				return isValid;
			}
		},

		// validate invoice amount for change screen
		onValidateInvoice: function(oEvent) {
			var oSource = this.qDialog.getModel("resultModel1").getProperty("/Header/InvVal");
			var newVal = sap.ui.getCore().byId("txtInvvaluechng").getValue();

			console.log("Source of Event:", this._calculatedTotal, "newVal", newVal);

			// Check if the source is a valid input field and can return a value
			newVal = parseFloat(newVal) || 0;

			// Assuming _calculatedTotal is already defined somewhere in your code
			if (newVal !== parseFloat(this._calculatedTotal)) {
				// Logic to handle when the entered invoice value does not match the calculated total
				sap.m.MessageToast.show("Invoice value does not match the calculated total.");
			} else {
				// Logic when the values match
				sap.m.MessageToast.show("Invoice value is valid.");
			}

		},

		// event handler for handling update button press event -post call to updata data from change screen
		// onPostDataUpdate: function(oEvent) {
		// 	if (this.updateFlag === "updated") {
		// 		sap.m.MessageBox.show("Invoice already Posted");
		// 		return;
		// 	} else if (this.updateFlag === "deleted") {
		// 		sap.m.MessageBox.show("Invoice Items Delted. Cannot Post");
		// 		return;
		// 	}
		// 	var validFlag = this.onValidate1();
		// 	// Check if validation passed
		// 	if (!validFlag) {
		// 		MessageToast.show("Please enter all mandatory field values");
		// 		return; // Stop further processing if validation fails
		// 	}
		// 	this.onValidateInvoice();
		// 	var invval = sap.ui.getCore().byId("txtInvvaluechng").getValue();
		// 	var blart = "",
		// 		zblnr = "";
		// 	if (this.doctype === "KG") {
		// 		blart = "KG";
		// 		zblnr = sap.ui.getCore().byId("txtveninvchng").getValue();
		// 	}
		// 	if (parseInt(invval) <= 0) {
		// 		MessageBox.show("Invalid invoice Amount : " + invval + " Please check");
		// 		return;
		// 	}
		// 	var invoiceDate = sap.ui.getCore().byId("oinvoicedatechng").getValue();
		// 	var commInvoiceDate = sap.ui.getCore().byId("ocomminvoicedatchng").getValue();
		// 	var baseDate = sap.ui.getCore().byId("obasedatechng").getValue();
		// 	var dueDate = sap.ui.getCore().byId("oduedatechng").getValue();
		// 	// Retrieve date values and format them
		// 	if (invoiceDate && !invoiceDate.includes("-")) {
		// 		invoiceDate = invoiceDate.substr(0, 4) + "-" + invoiceDate.substr(4, 2) + "-" + invoiceDate.substr(6, 2);
		// 	}

		// 	if (commInvoiceDate === "--") {
		// 		commInvoiceDate = "";
		// 	}
		// 	if (baseDate === "--") {
		// 		baseDate = "";
		// 	}

		// 	if (commInvoiceDate && !commInvoiceDate.includes("-")) {
		// 		commInvoiceDate = commInvoiceDate.substr(0, 4) + "-" + commInvoiceDate.substr(4, 2) + "-" + commInvoiceDate.substr(6, 2);
		// 	}
		// 	if (baseDate && !baseDate.includes("-")) {
		// 		baseDate = baseDate.substr(0, 4) + "-" + baseDate.substr(4, 2) + "-" + baseDate.substr(6, 2);
		// 	}
		// 	// Populate the header details as before
		// 	var oHeader = {
		// 		"Blart": blart,
		// 		"EL": this.el,
		// 		"Belnr": sap.ui.getCore().byId("docnodchng").getValue(),
		// 		"Ebeln": this.po,
		// 		"Lifnr": this.lifnr,
		// 		"Name1": sap.ui.getCore().byId("txtsuppnamechng").getValue(),
		// 		"GstLocation": sap.ui.getCore().byId("txtgstlocchng").getValue(),
		// 		"GstNo": sap.ui.getCore().byId("txtgstnochng").getValue(),
		// 		"Msme": sap.ui.getCore().byId("txtmsmechng").getValue(),
		// 		"Advance": sap.ui.getCore().byId("txtunadjustedchng").getValue() || "0.00",
		// 		"Bukrs": sap.ui.getCore().byId("txtcompcodechng").getValue(),
		// 		"Name2": sap.ui.getCore().byId("txtcompanychng").getValue(),
		// 		"Department": this.deptName,
		// 		"DepartmentDesc": "",
		// 		"TaxStatus": sap.ui.getCore().byId("txtTaxStatuschng").getValue(),
		// 		"Credit": "",
		// 		"GstInvNo": sap.ui.getCore().byId("txtgstinvoicechng").getValue(),
		// 		"GstInvDate": invoiceDate,
		// 		"CommInvNo": sap.ui.getCore().byId("txtcomminvoicechng").getValue(),
		// 		"CommInvDate": commInvoiceDate,
		// 		"BUPLA": sap.ui.getCore().byId("obusinessplacechng").getValue(),
		// 		"ZTERM": sap.ui.getCore().byId("txtTermPaymentchng").getValue(),
		// 		"BDATE": baseDate,
		// 		"DelCost": sap.ui.getCore().byId("txtunplannedchng").getValue(),
		// 		"DueDate": dueDate,
		// 		"SECCODE": sap.ui.getCore().byId("oseccodechng").getValue(),
		// 		"InvVal": invval,
		// 		"App1": sap.ui.getCore().byId("comboApprover1chng").getSelectedKey(),
		// 		"App2": sap.ui.getCore().byId("comboApprover2chng").getSelectedKey(),
		// 		"App3": sap.ui.getCore().byId("comboApprover3chng").getSelectedKey(),
		// 		"Action": "",
		// 		"Long_Text": sap.ui.getCore().byId("oRemarkschng").getValue(),
		// 		"ACC_NO": sap.ui.getCore().byId("txtbankAcchg").getValue(),
		// 		"ACC_NAME": sap.ui.getCore().byId("txtAcHoderchg").getValue(),
		// 		"IFSC_CODE": sap.ui.getCore().byId("txtIfscchg").getValue(),

		// 		"TOTAL_TAX": sap.ui.getCore().byId("txtTaxchng").getValue(),
                   
		// 		"HeaderToItem": [] // Initialize line items array
		// 	};
		
		// 	// Get the table and selected items
		// 	var oTable;
		// 	if (this.doctype === "KG") { // for credit note

		// 		oTable = sap.ui.getCore().byId("tblItemscnchng"); // without PO
		// 		var aTableItems = oTable.getSelectedItems();

		// 		aTableItems.forEach(function(oItem) {
		// 			var oCells = oItem.getCells();

		// 			// fetch line item data
		// 			oHeader.HeaderToItem.push({
		// 				"Belnr": sap.ui.getCore().byId("docnodchng").getValue(),
		// 				"Line_item": oCells[6].getText(),
		// 				"GrnSrn": oCells[0].getValue(),
		// 				"WBS_ELEMENT": oCells[1].getValue(),
		// 				"Quantity": "0.00",
		// 				"RecQty": "0.00",
		// 				"BalQty": "0.00",
		// 				"Rate": "0.00",
		// 				"GstPerc": oCells[3].getValue(),
		// 				"Werks": sap.ui.getCore().byId("txtPlantchg").getValue(),
		// 				"Amount": oCells[4].getValue(),
		// 				"TaxCode": oCells[2].getValue(),
		// 				"HsnSac": oCells[5].getValue()
		// 			});
		// 		}.bind(this));

		// 	} else { // for invoice
		// 		if (this.po === "") {
		// 			oTable = sap.ui.getCore().byId("myTablechng"); // without PO
		// 		} else {
		// 			oTable = sap.ui.getCore().byId("myTable"); // with PO
		// 		}
		// 		var aTableItems = oTable.getItems();

		// 		// Process both selected and unselected items
		// 		aTableItems.forEach(function(oItem) {

		// 			var oContext = oItem.getBindingContext(); // Get binding context of the row
		// 			var oCells = oItem.getCells(); // Get cells of the row
		// 			var wbs, cc, desc, gsrn, matname, taxcd, recqty, unit, rate, gst, amt, hsn;
		// 			if (this.po === "") {
		// 				cc = "";
		// 				desc = "";
		// 				wbs = oCells[2].getValue();
		// 				gsrn = oCells[0].getValue();
		// 				matname = oCells[1].getValue();
		// 				taxcd = oCells[5].getValue();
		// 				recqty = oCells[7].getValue();
		// 				unit = oCells[9].getValue();
		// 				rate = oCells[10].getValue();
		// 				gst = oCells[11].getValue() || "0.00";
		// 				amt = oCells[12].getValue();
		// 				hsn = oCells[17].getValue();

		// 			} else {
		// 				wbs = oCells[21].getText();
		// 				cc = oCells[16].getText();
		// 				desc = oCells[2].getText();
		// 				gsrn = oCells[0].getText();
		// 				matname = oCells[1].getText();
		// 				taxcd = oCells[5].getText();
		// 				recqty = oCells[7].getText();
		// 				unit = oCells[9].getText();
		// 				rate = oCells[10].getText();
		// 				gst = oCells[11].getText() || "0.00";
		// 				amt = oCells[12].getText();
		// 				hsn = oCells[17].getText();
		// 			}

		// 			var sLOEKZ = ""; // Default to empty string
		// 			if (!oItem.getSelected()) {
		// 				sLOEKZ = "X"; // Mark unselected items with LOEKZ as 'X'
		// 			}
		// 			oHeader.HeaderToItem.push({
		// 				"Belnr": oCells[19].getText(),
		// 				"Line_item": oCells[20].getText(),
		// 				"Ebeln": oCells[3].getText(),
		// 				"PoItem": oCells[4].getText(),
		// 				"GrnSrn": gsrn,
		// 				"Matnr": oCells[15].getText(),
		// 				"Name3": matname,
		// 				"CostCenter": cc,
		// 				"WBS_ELEMENT": wbs,
		// 				"Description": desc,
		// 				"Quantity": oCells[6].getText() || "0.00",
		// 				"RecQty": recqty,
		// 				"BalQty": oCells[8].getText() || "0.00",
		// 				"Unit": unit,
		// 				"Rate": rate,
		// 				"GstPerc": gst,
		// 				"Amount": amt,
		// 				"TaxCode": taxcd,
		// 				"HsnSac": hsn,
		// 				"Werks": oCells[18].getText(),
		// 				"Loekz": sLOEKZ,
		// 				DELIVERY_COST: oCells[13].getText() || "0.00",
		// 				DEL_TAX_CODE: oCells[14].getText() || ""
		// 			});
		// 		}.bind(this));

		// 	}
		// 	console.log(oHeader);
		// 	// return;
		// 	// Post data to OData service
		// 	var oModel = this.getOwnerComponent().getModel();
		// 	BusyIndicator.show(0);

		// 	oModel.create("/MMHEADERSet", oHeader, {
		// 		success: function(oResponse) {
		// 			BusyIndicator.hide();
		// 			MessageBox.show("Data posted successfully!");
		// 			this.updateFlag = "updated";
		// 			sap.ui.getCore().byId("btnUpdatechng").setEnabled(false);
		// 		}.bind(this),
		// 		error: function(oError) {
		// 			BusyIndicator.hide();
		// 			var errMsg = "";
		// 			try {
		// 				errMsg = JSON.parse(oError.responseText).error.message.value;
		// 			} catch (e) {
		// 				errMsg = oError.responseText;
		// 			}
		// 			MessageBox.error("Error posting data: " + errMsg);
		// 		}.bind(this)
		// 	});
		// },

onPostDataUpdate: function(oEvent) {
    if (this.updateFlag === "updated") {
        sap.m.MessageBox.show("Invoice already Posted");
        return;
    } else if (this.updateFlag === "deleted") {
        sap.m.MessageBox.show("Invoice Items Deleted. Cannot Post");
        return;
    }

    var validFlag = this.onValidate1();
    if (!validFlag) {
        MessageToast.show("Please enter all mandatory field values");
        return;
    }

    this.onValidateInvoice();
    var invval = sap.ui.getCore().byId("txtInvvaluechng").getValue();
    var blart = "", zblnr = "";

    if (this.doctype === "KG") {
        blart = "KG";
        zblnr = sap.ui.getCore().byId("txtveninvchng").getValue();
    }

    if (parseInt(invval) <= 0) {
        MessageBox.show("Invalid invoice Amount: " + invval + " Please check");
        return;
    }

    var invoiceDate = sap.ui.getCore().byId("oinvoicedatechng").getValue();
    var commInvoiceDate = sap.ui.getCore().byId("ocomminvoicedatchng").getValue();
    var baseDate = sap.ui.getCore().byId("obasedatechng").getValue();
    var dueDate = sap.ui.getCore().byId("oduedatechng").getValue();

    if (invoiceDate && !invoiceDate.includes("-")) {
        invoiceDate = invoiceDate.substr(0, 4) + "-" + invoiceDate.substr(4, 2) + "-" + invoiceDate.substr(6, 2);
    }
    if (commInvoiceDate === "--") commInvoiceDate = "";
    if (baseDate === "--") baseDate = "";
    if (commInvoiceDate && !commInvoiceDate.includes("-")) {
        commInvoiceDate = commInvoiceDate.substr(0, 4) + "-" + commInvoiceDate.substr(4, 2) + "-" + commInvoiceDate.substr(6, 2);
    }
    if (baseDate && !baseDate.includes("-")) {
        baseDate = baseDate.substr(0, 4) + "-" + baseDate.substr(4, 2) + "-" + baseDate.substr(6, 2);
    }

    ////////////////////////added to aparna plant not updated 11/09/25
    function getCellValue(cell) {
        if (cell.getText) {
            return cell.getText();
        } else if (cell.getValue) {
            return cell.getValue();
        }
        return "";
    }
/////////////////////////////////////////////////////
    var oHeader = {
        "Blart": blart,
        "EL": this.el,
        "Belnr": sap.ui.getCore().byId("docnodchng").getValue(),
        "Ebeln": this.po,
        "Lifnr": this.lifnr,
        "Name1": sap.ui.getCore().byId("txtsuppnamechng").getValue(),
        "GstLocation": sap.ui.getCore().byId("txtgstlocchng").getValue(),
        "GstNo": sap.ui.getCore().byId("txtgstnochng").getValue(),
        "Msme": sap.ui.getCore().byId("txtmsmechng").getValue(),
        "Advance": sap.ui.getCore().byId("txtunadjustedchng").getValue() || "0.00",
        "Bukrs": sap.ui.getCore().byId("txtcompcodechng").getValue(),
        "Name2": sap.ui.getCore().byId("txtcompanychng").getValue(),
        "Department": this.deptName,
        "DepartmentDesc": "",
        "TaxStatus": sap.ui.getCore().byId("txtTaxStatuschng").getValue(),
        "Credit": "",
        "GstInvNo": sap.ui.getCore().byId("txtgstinvoicechng").getValue(),
        "GstInvDate": invoiceDate,
        "CommInvNo": sap.ui.getCore().byId("txtcomminvoicechng").getValue(),
        "CommInvDate": commInvoiceDate,
        "BUPLA": sap.ui.getCore().byId("obusinessplacechng").getValue(),
        "ZTERM": sap.ui.getCore().byId("txtTermPaymentchng").getValue(),
        "BDATE": baseDate,
        "DelCost": sap.ui.getCore().byId("txtunplannedchng").getValue(),
        "DueDate": dueDate,
        "SECCODE": sap.ui.getCore().byId("oseccodechng").getValue(),
        "InvVal": invval,
        "App1": sap.ui.getCore().byId("comboApprover1chng").getSelectedKey(),
        "App2": sap.ui.getCore().byId("comboApprover2chng").getSelectedKey(),
        "App3": sap.ui.getCore().byId("comboApprover3chng").getSelectedKey(),
        "Action": "",
        "Long_Text": sap.ui.getCore().byId("oRemarkschng").getValue(),
        "ACC_NO": sap.ui.getCore().byId("txtbankAcchg").getValue(),
        "ACC_NAME": sap.ui.getCore().byId("txtAcHoderchg").getValue(),
        "IFSC_CODE": sap.ui.getCore().byId("txtIfscchg").getValue(),
        "TOTAL_TAX": sap.ui.getCore().byId("txtTaxchng").getValue(),
        "HeaderToItem": []
    };

    var oTable;
    if (this.doctype === "KG") { 
        oTable = sap.ui.getCore().byId("tblItemscnchng"); 
        var aTableItems = oTable.getSelectedItems();

        aTableItems.forEach(function(oItem) {
            var oCells = oItem.getCells();
            oHeader.HeaderToItem.push({
                "Belnr": sap.ui.getCore().byId("docnodchng").getValue(),
                "Line_item": getCellValue(oCells[6]),
                "GrnSrn": getCellValue(oCells[0]),
                "WBS_ELEMENT": getCellValue(oCells[1]),
                "Quantity": "0.00",
                "RecQty": "0.00",
                "BalQty": "0.00",
                "Rate": "0.00",
                "GstPerc": getCellValue(oCells[3]),
                "Werks": sap.ui.getCore().byId("txtPlantchg").getValue(),
                "Amount": getCellValue(oCells[4]),
                "TaxCode": getCellValue(oCells[2]),
                "HsnSac": getCellValue(oCells[5])
            });
        }.bind(this));

    } else { 
        if (this.po === "") {
            oTable = sap.ui.getCore().byId("myTablechng"); 
        } else {
            oTable = sap.ui.getCore().byId("myTable"); 
        }
        var aTableItems = oTable.getItems();

        aTableItems.forEach(function(oItem) {
            var oCells = oItem.getCells(); 
            var werks = "";////////////////////////added to aparna plant not updated 11/09/25

            if (this.po === "") {
                werks = sap.ui.getCore().byId("txtPlantchg").getValue(); 
            } else {
                werks = getCellValue(oCells[18]); ////////////////////////added to aparna plant not updated 11/09/25
            }

            var sLOEKZ = "";
            if (!oItem.getSelected()) {
                sLOEKZ = "X";
            }

            oHeader.HeaderToItem.push({
                "Belnr": getCellValue(oCells[19]),
                "Line_item": getCellValue(oCells[20]),
                "Ebeln": getCellValue(oCells[3]),
                "PoItem": getCellValue(oCells[4]),
                "GrnSrn": getCellValue(oCells[0]),
                "Matnr": getCellValue(oCells[15]),
                "Name3": getCellValue(oCells[1]),
                "CostCenter": getCellValue(oCells[16]),
                "WBS_ELEMENT": getCellValue(oCells[21]),
                "Description": getCellValue(oCells[2]),
                "Quantity": getCellValue(oCells[6]) || "0.00",
                "RecQty": getCellValue(oCells[7]),
                "BalQty": getCellValue(oCells[8]) || "0.00",
                "Unit": getCellValue(oCells[9]),
                "Rate": getCellValue(oCells[10]),
                "GstPerc": getCellValue(oCells[11]) || "0.00",
                "Amount": getCellValue(oCells[12]),
                "TaxCode": getCellValue(oCells[5]),
                "HsnSac": getCellValue(oCells[17]),
                "Werks": werks,   ////////////////////////added to aparna plant not updated 11/09/25
                "Loekz": sLOEKZ,
                DELIVERY_COST: getCellValue(oCells[13]) || "0.00",
                DEL_TAX_CODE: getCellValue(oCells[14]) || ""
            });
        }.bind(this));
    }

    console.log(oHeader);

    var oModel = this.getOwnerComponent().getModel();
    BusyIndicator.show(0);

    oModel.create("/MMHEADERSet", oHeader, {
        success: function(oResponse) {
            BusyIndicator.hide();
            MessageBox.show("Data posted successfully!");
            this.updateFlag = "updated";
            sap.ui.getCore().byId("btnUpdatechng").setEnabled(false);
        }.bind(this),
        error: function(oError) {
            BusyIndicator.hide();
            var errMsg = "";
            try {
                errMsg = JSON.parse(oError.responseText).error.message.value;
            } catch (e) {
                errMsg = oError.responseText;
            }
            MessageBox.error("Error posting data: " + errMsg);
        }.bind(this)
    });
},



		// function to calculate invoice amount for change screen
		calculateTotalWithUnplannedCost: function() {
			var totalSum = 0;
			// Use the stored unplanned cost value
			var unplannedCostValue = this._unplannedCostValue || 0;
			var oTable;
			if (this.po === "") {
				oTable = sap.ui.getCore().byId("myTablechng");
			} else {
				oTable = sap.ui.getCore().byId("myTable");
			}
			// Use the ID of your table
			var selectedItems = oTable.getSelectedItems(); // Get currently selected items
			var totaltax = 0;
			var totalRcm = 0;
			// Loop through the selected rows and calculate the total
			selectedItems.forEach(function(item) {
				var gstPercentage, itemAmount, rcmcode;
				var delCost = 0;
				var context = item.getBindingContext("resultModel1"); // Use the appropriate model name
				var oCells = item.getCells();

				if (context) {
					gstPercentage = parseFloat(context.getProperty("GstPerc")) || 0;
					itemAmount = parseFloat(context.getProperty("Amount")) || 0;
					delCost = parseFloat(context.getProperty("DELIVERY_COST")) || 0;
					rcmcode = context.getProperty("TaxCode");
				} else {
					MessageToast.show("Message");

					gstPercentage = parseFloat(oCells[11].getValue()) || 0;
					itemAmount = parseFloat(oCells[12].getValue()) || 0;
					rcmcode = oCells[5].getValue();
				}
				var tax1 = 0,
					tax2 = 0;
				if (!isNaN(gstPercentage) && !isNaN(itemAmount)) {
					var calculatedValue = (gstPercentage * itemAmount / 100) + itemAmount;
					totalSum += calculatedValue; // Add calculated value to the total
					tax1 = gstPercentage * itemAmount / 100;
				}

				var delTax = parseFloat(gstPercentage * delCost / 100);
				totalSum = totalSum + delTax + delCost;
				tax2 = delTax;
				totaltax = totaltax + tax1 + tax2;

				if ((rcmcode === "R1") || (rcmcode === "R2") || (rcmcode === "R3") || (rcmcode === "R4") || (rcmcode === "R5") || (rcmcode ===
						"R6") || (rcmcode === "R7") || (rcmcode === "R8") || (rcmcode === "RA") || (rcmcode === "RB") || (rcmcode === "RC") || (
						rcmcode === "RD")) {
					totalRcm = totalRcm + tax1 + tax2;
				}
			});
			// Add the unplanned delivery cost to the total
			var finalTotal = totalSum + unplannedCostValue - totalRcm;

			// Store the calculated total in a global variable to use in the post function
			this._calculatedTotal = finalTotal;

			// Format the final total to preserve its exact precision
			var formattedTotal = finalTotal.toString();

			sap.ui.getCore().byId("txtInvvaluechng").setValue(finalTotal.toFixed(2));
			sap.ui.getCore().byId("txtTaxchng").setValue(totaltax.toFixed(2));
			////////////////////////////////////////////

			// odataModel = this.getOwnerComponent().getModel();
			// var	afilter = [new Filter("InvVal", FilterOperator.EQ, finalTotal.toFixed(2)),
			// 		new Filter("Werks", FilterOperator.EQ, this.plant)
			// 	];
			// 	if (this.el === "X") {
			// 		afilter.push(new Filter("EL", FilterOperator.EQ, this.el));
			// 	}
			// this.fillApprover1(afilter, function() {

			// }.bind(this));

		},

		// function to selet all items in change invoice screen
		checkAll1: function(oEvent) {
			var oTable;
			if (this.po === "") {
				oTable = sap.ui.getCore().byId("myTablechng");
			} else {
				oTable = sap.ui.getCore().byId("myTable");
			}
			var aItems = oTable.getItems(); // Get all rows in the table

			// Loop through each row to select it
			aItems.forEach(function(oItem) {
				oItem.setSelected(true); // Select the item
			});
			this.calculateTotalWithUnplannedCost();
			sap.m.MessageToast.show("Total including unplanned delivery cost: " + this._calculatedTotal.toFixed(2));
		},

		// function to unselet all items in change invoice screen
		HandleDeselect1: function(oEvent) {
			// Access the table inside the fragment using Fragment.byId
			var oTable;
			if (this.po === "") {
				oTable = sap.ui.getCore().byId("myTablechng");
			} else {
				oTable = sap.ui.getCore().byId("myTable");
			}
			if (!oTable) {
				sap.m.MessageToast.show("Table not found.");
				return;
			}

			var aItems = oTable.getItems(); // Get all rows in the table
			if (aItems.length > 0) {
				// Deselect each item
				aItems.forEach(function(oItem) {
					oItem.setSelected(false); // Deselect the item
				});
			} else {
				sap.m.MessageToast.show("No items found to deselect.");
				return;
			}
			this.calculateTotalWithUnplannedCost();
			sap.m.MessageToast.show("Total including unplanned delivery cost: " + this._calculatedTotal.toFixed(2));
		},

		///////////////**********************    ALL SCREENS VALUE HELP (F4) FUNCTIONS    ***********************/////////////////

		// Value help request for Vendor on invoice/ down payment screens
		onValueHelpRequestVendor1: function(oEvent) {
			var oView = this.getView();
			var oInput = oEvent.getSource();

			if (!this._oVendorDialog) {
				this._oVendorDialog = new sap.m.Dialog({
					title: "Select Vendor",
					contentWidth: "60%",
					content: [
						new sap.m.SearchField({
							placeholder: "Search Vendors",
							liveChange: this.onSearchVendor2wpo.bind(this)
						}),
						new sap.m.Table({
							id: "vendorTable",
							inset: true,
							columns: [
								new sap.m.Column({
									header: new sap.m.Label({
										text: "Vendor"
									})
								}),
								new sap.m.Column({
									header: new sap.m.Label({
										text: "Vendor Name"
									})
								}),
								new sap.m.Column({
									visible: true,
									header: new sap.m.Label({
										text: "Gst No"

									})
								}),
								new sap.m.Column({
									visible: true,
									header: new sap.m.Label({
										text: "Gst Loc/ State"

									})
								}),
								new sap.m.Column({
									visible: true,
									header: new sap.m.Label({
										text: "City"

									})
								})
							]
						})
					],
					buttons: [
						new sap.m.Button({
							text: "Close",
							press: function() {
								this._oVendorDialog.close();
							}.bind(this)
						})
					]
				});

				oView.addDependent(this._oVendorDialog);
			}
			this._oVendorDialog.getContent()[0].setValue();
			// Fetch data from OData service and bind it to the table for Vendor
			var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");
			var oTable = this._oVendorDialog.getContent()[1];
			var afilters = [new Filter("Bukrs", FilterOperator.EQ, this.ccfilter)];
			oModel.read("/VENDORSet", {
				filters: afilters,
				success: function(oData) {
					if (oData && oData.results && oData.results.length > 0) {
						var oJSONModel = new sap.ui.model.json.JSONModel();
						oJSONModel.setData({
							vendors: oData.results
						});
						oTable.setModel(oJSONModel);
						oTable.bindItems({
							path: "/vendors",
							template: new sap.m.ColumnListItem({
								type: "Active", // Make the row clickable
								cells: [
									new sap.m.Text({
										text: "{LIFNR}" // Vendor code
									}),
									new sap.m.Text({
										text: "{NAME1}" // Vendor description/name
									}),
									new sap.m.Text({
										text: "{STCD3}" // Vendor code
									}),
									new sap.m.Text({
										text: "{Region}" // Vendor description/name
									}),
									new sap.m.Text({
										text: "{City1}" // Vendor description/name
									})
								]
							})
						});

						// Add selection event handler - when item is selected from vendor dialog
						oTable.attachItemPress(function(oEvent) {
							var oSelectedItem = oEvent.getParameter("listItem");
							var oContext = oSelectedItem.getBindingContext();

							// Get the selected vendor's name
							var sSelectedVendorName = oContext.getProperty("NAME1");
							var sSelectedVendorCode = oContext.getProperty("LIFNR");
							var sSelectedGSTNo = oContext.getProperty("STCD3");
							var sSelectedGSTLoc = oContext.getProperty("Region");
							var sSelectedMsme = oContext.getProperty("Msme");

							this.venfilter = sSelectedVendorCode;
							this.venname = sSelectedVendorName;
							// Update the Input field with the selected vendor's name
							oInput.setValue(sSelectedVendorName);
							console.log(poFlag);

							// updating down payment screen
							if (poFlag === 4) {
								oInput.setValue(sSelectedVendorCode);
								this.byId("inpVendorNamech").setValue(sSelectedVendorName);

								this.byId("inpbankAc").setValue("");
								this.byId("inpAcHoder").setValue("");
								this.byId("inpIfsc").setValue("");

								this.byId("inpbankAcch").setValue("");
								this.byId("inpAcHoderch").setValue("");
								this.byId("inpIfscch").setValue("");

								var aTableItems = this.byId("downpaymentreq").getItems();
								aTableItems.forEach(function(oItem) {
									var oCells = oItem.getCells(); // Get cells of the row
									oCells[2].setValue();
									oCells[3].setValue();
								});
							}
							// updating credit note screen
							else if (poFlag === 5) {
								oInput.setValue(sSelectedVendorName);
								this.byId("txtsuppname1cn").setValue(sSelectedVendorCode);
								console.log(sSelectedVendorCode + "," + sSelectedGSTNo + "," + sSelectedGSTLoc);
								this.byId("txtgstncn").setValue(sSelectedGSTNo);
								this.byId("txtgstloccn").setValue(sSelectedGSTLoc);

								var oResultModel = oView.getModel("resultModel");
								oResultModel.setProperty("/Header/Lifnr", sSelectedVendorCode);
							}
							// updating invoice without PO screen
							else if (poFlag === 1) {
								var oResultModel = oView.getModel("resultModel");
								oResultModel.setProperty("/Vendor", sSelectedVendorName);

								this.byId("txtsuppname1wpo").setValue(sSelectedVendorCode);
								this.byId("txtgstnowpo").setValue(sSelectedGSTNo);
								this.byId("txtgstlocwpo").setValue(sSelectedGSTLoc);
								this.byId("txtmsmewpo").setValue(sSelectedMsme);
								this.byId("txtbankAcwpo").setValue();
								this.byId("txtAcHoderwpo").setValue();
								this.byId("txtIfscwpo").setValue();
							}
							// updating change screen
							else if (poFlag === 3) {
								// this.byId("txtsuppname1wpo").setValue(sSelectedVendorCode);
								this.lifnr = sSelectedVendorCode;
								sap.ui.getCore().byId("txtgstnochng").setValue(sSelectedGSTNo);
								sap.ui.getCore().byId("txtgstlocchng").setValue(sSelectedGSTLoc);
								sap.ui.getCore().byId("txtmsmechng").setValue(sSelectedMsme);

								sap.ui.getCore().byId("txtbankAcchg").setValue();
								sap.ui.getCore().byId("txtAcHoderchg").setValue();
								sap.ui.getCore().byId("txtIfscchg").setValue();

							}
							// Close the dialog after selection
							this._oVendorDialog.close();
							// Code added for setting bank details 
							var afilters1 = [new Filter("LIFNR", FilterOperator.EQ, this.venfilter)];
							oModel.read("/BANKSet", {
								filters: afilters1,
								success: function(oData) {
									if (oData && oData.results && oData.results.length === 1) {
										if (poFlag === 1) { // in without po screen
											this.byId("txtbankAcwpo").setShowValueHelp(false);
											this.byId("txtbankAcwpo").setValue(oData.results[0].BANKN);
											this.byId("txtAcHoderwpo").setValue(oData.results[0].KOINH);
											this.byId("txtIfscwpo").setValue(oData.results[0].BANKL);
										} else if (poFlag === 3) { //in change screeh
											sap.ui.getCore().byId("txtbankAcchg").setShowValueHelp(false);
											sap.ui.getCore().byId("txtbankAcchg").setValue(oData.results[0].BANKN);
											sap.ui.getCore().byId("txtAcHoderchg").setValue(oData.results[0].KOINH);
											sap.ui.getCore().byId("txtIfscchg").setValue(oData.results[0].BANKL);
											sap.ui.getCore().byId("txtbankAcchg").setEditable(false);
										} else if (poFlag === 4) { // in down payment screen
											this.byId("inpbankAc").setShowValueHelp(false);
											this.byId("inpbankAc").setEditable(false);
											this.byId("inpbankAc").setValue(oData.results[0].BANKN);
											this.byId("inpAcHoder").setValue(oData.results[0].KOINH);
											this.byId("inpIfsc").setValue(oData.results[0].BANKL);

											this.byId("inpbankAcch").setShowValueHelp(false);
											this.byId("inpbankAcch").setValue(oData.results[0].BANKN);
											this.byId("inpAcHoderch").setValue(oData.results[0].KOINH);
											this.byId("inpIfscch").setValue(oData.results[0].BANKL);
											this.byId("inpbankAcch").setEditable(false);
										}

									} else if (oData && oData.results && oData.results.length > 1) {
										if (poFlag === 1) {
											this.byId("txtbankAcwpo").setShowValueHelp(true);
										} else if (poFlag === 3) {
											sap.ui.getCore().byId("txtbankAcchg").setShowValueHelp(true);
											sap.ui.getCore().byId("txtbankAcchg").setEditable(true);
										} else if (poFlag === 4) {
											this.byId("inpbankAc").setShowValueHelp(true);
											this.byId("inpbankAc").setEditable(true);
											this.byId("inpbankAcch").setShowValueHelp(true);
											this.byId("inpbankAcch").setEditable(true);

										}
									}
								}.bind(this),
								error: function(oError) {
									sap.m.MessageToast.show("Error fetching bank details.");
								}
							});

						}.bind(this));

						this._oVendorDialog.open();
					} else {
						sap.m.MessageToast.show("No vendors available.");
					}
				}.bind(this),
				error: function(oError) {
					sap.m.MessageToast.show("Error fetching data from OData service.");
				}
			});
		},
		// function to searc vendors
		onSearchVendor2wpo: function(oEvent) {
			var vendor2WpoDlg = oEvent.getSource().getParent();
			var query = oEvent.getParameter("newValue"); // Get the search query
			var binding2 = vendor2WpoDlg.getContent()[1].getBinding("items"); // Get the table binding
			// Prepare filters
			var deptFilter = [];
			var filters = [];
			if (query) {
				deptFilter = [new Filter("LIFNR", FilterOperator.Contains, query),
					new sap.ui.model.Filter("NAME1", sap.ui.model.FilterOperator.Contains, query)
				];
				filters = new sap.ui.model.Filter(deptFilter, false);
			}
			// Apply filters to the binding
			binding2.filter(filters, "Application");
		},

		// Value help request for Bank Ac on without PO create screen
		onValueHelpRequestBankAc: function(oEvent) {
			var oView = this.getView();
			var oInput = oEvent.getSource();

			if (!this._oBankDialog) {
				this._oBankDialog = new sap.m.Dialog({
					title: "Select Bank Account",
					contentWidth: "50%",
					content: [
						new sap.m.SearchField({
							placeholder: "Search Bank Account No",
							liveChange: this.onSearchBankDet.bind(this)
						}),
						new sap.m.Table({
							id: "bankTable",
							inset: true,
							columns: [
								new sap.m.Column({
									header: new sap.m.Label({
										text: "Bank Account No."
									})
								}),
								new sap.m.Column({
									header: new sap.m.Label({
										text: "Account Holder"
									})
								})
							]
						})
					],
					buttons: [
						new sap.m.Button({
							text: "Close",
							press: function() {
								this._oBankDialog.close();
							}.bind(this)
						})
					]
				});

				oView.addDependent(this._oBankDialog);
			}
			this._oBankDialog.getContent()[0].setValue();

			// Fetch data from OData service and bind it to the table for Vendor
			var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");
			var oTable = this._oBankDialog.getContent()[1];
			var afilters = [new Filter("LIFNR", FilterOperator.EQ, this.venfilter)];
			oModel.read("/BANKSet", {
				filters: afilters,
				success: function(oData) {
					if (oData && oData.results && oData.results.length > 0) {
						var oJSONModel = new sap.ui.model.json.JSONModel();
						oJSONModel.setData({
							acs: oData.results
						});

						oTable.setModel(oJSONModel);
						oTable.bindItems({
							path: "/acs",
							template: new sap.m.ColumnListItem({
								type: "Active", // Make the row clickable
								cells: [
									new sap.m.Text({
										text: "{BANKN}" // Vendor code
									}),
									new sap.m.Text({
										text: "{KOINH}" // Vendor description/name
									})
								]
							})
						});

						// Add selection event handler
						oTable.attachItemPress(function(oEvent) {
							var oSelectedItem = oEvent.getParameter("listItem");
							var oContext = oSelectedItem.getBindingContext();

							// Get the selected vendor's name
							var sSelectedAcNo = oContext.getProperty("BANKN");
							var sSelectedAcHold = oContext.getProperty("KOINH");
							var sSelectedIfsc = oContext.getProperty("BANKL");

							oInput.setValue(sSelectedAcNo);
							// Optionally update the model if needed
							var oResultModel = oView.getModel("resultModel");
							oResultModel.setProperty("/BankAccount", sSelectedAcNo);
							// updating invoice with PO screen
							if (poFlag === 0) {
								this.byId("txtAcHoder").setValue(sSelectedAcHold);
								this.byId("txtIfsc").setValue(sSelectedIfsc);
							}
							// updating invoice without PO screen
							else if (poFlag === 1) {
								this.byId("txtAcHoderwpo").setValue(sSelectedAcHold);
								this.byId("txtIfscwpo").setValue(sSelectedIfsc);
							}
							// updating change screen
							else if (poFlag === 3) {
								sap.ui.getCore().byId("txtAcHoderchg").setValue(sSelectedAcHold);
								sap.ui.getCore().byId("txtIfscchg").setValue(sSelectedIfsc);
							}
							// updating down payment screen
							else if (poFlag === 4) {
								this.byId("inpAcHoder").setValue(sSelectedAcHold);
								this.byId("inpIfsc").setValue(sSelectedIfsc);
								this.byId("inpAcHoderch").setValue(sSelectedAcHold);
								this.byId("inpIfscch").setValue(sSelectedIfsc);
							}

							// Close the dialog after selection
							this._oBankDialog.close();
						}.bind(this));

						this._oBankDialog.open();
					} else {
						sap.m.MessageToast.show("No Accounts available.");
					}
				}.bind(this),
				error: function(oError) {
					sap.m.MessageToast.show("Error fetching data from OData service.");
				}
			});
		},
		// function to search bank details
		onSearchBankDet: function(oEvent) {
			var bankAcDlg = oEvent.getSource().getParent();
			var query = oEvent.getParameter("newValue"); // Get the search query
			var binding2 = bankAcDlg.getContent()[1].getBinding("items"); // Get the table binding
			// Prepare filters
			var deptFilter = [];
			var filters = [];
			if (query) {
				deptFilter = [new Filter("BANKN", FilterOperator.Contains, query),
					new sap.ui.model.Filter("KOINH", sap.ui.model.FilterOperator.Contains, query)
				];
				filters = new sap.ui.model.Filter(deptFilter, false);
			}
			// Apply filters to the binding
			binding2.filter(filters, "Application");
		},

		// Value help request for Payment Terms on screens
		onValueHelpRequest1: function(oEvent) {
			var oView = this.getView();
			var oInput = oEvent.getSource(); // Input for Payment Term

			// Create the dialog if it doesn't exist
			if (!this._oTermPaymentDialog) {
				this._oTermPaymentDialog = new sap.m.Dialog({
					title: "Select Payment Terms",
					contentWidth: "50%",
					content: [
						new sap.m.SearchField({
							placeholder: "Search Payment Terms",
							liveChange: this.onSearchPayTermwpo.bind(this)
						}),
						new sap.m.Table({
							id: "termPaymentTable",
							inset: true,
							columns: [
								new sap.m.Column({
									header: new sap.m.Text({
										text: "Term Payment"
									})
								}),
								new sap.m.Column({
									header: new sap.m.Text({
										text: "Description"
									})
								})
							]
						})
					],
					buttons: [
						new sap.m.Button({
							text: "Close",
							press: function() {
								this._oTermPaymentDialog.close();
							}.bind(this)
						})
					]
				});

				oView.addDependent(this._oTermPaymentDialog);
			}
			this._oTermPaymentDialog.getContent()[0].setValue();
			// Fetch data from OData service and bind it to the table
			var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");
			var oTable = this._oTermPaymentDialog.getContent()[1]; // Table inside the dialog

			oModel.read("/TERM_PAYMENTSet", {
				success: function(oData) {
					if (oData && oData.results && oData.results.length > 0) {
						var oJSONModel = new sap.ui.model.json.JSONModel();
						oJSONModel.setData({
							termPayments: oData.results
						});

						oTable.setModel(oJSONModel);
						oTable.bindItems({
							path: "/termPayments",
							template: new sap.m.ColumnListItem({
								type: "Active", // Make the rows clickable
								cells: [
									new sap.m.Text({
										text: "{ZTERM}"
									}), // Term Payment
									new sap.m.Text({
										text: {
											parts: ["TEXT1", "ZTERM"],
											formatter: function(sTEXT1, sZTERM) {
												return sTEXT1 && sTEXT1.trim() !== "" ? sTEXT1 : sZTERM;
											}
										}
									}) // Description or fallback to ZTERM if empty
								]
							})
						});

						// Handle item press event
						oTable.attachItemPress(function(oEvent) {
							var oSelectedItem = oEvent.getParameter("listItem");
							var oContext = oSelectedItem.getBindingContext();

							// Get the selected ZTERM and TEXT1 values
							var sSelectedZTERM = oContext.getProperty("ZTERM");
							var sSelectedDesc = oContext.getProperty("TEXT1") || sSelectedZTERM;

							// Set the ZTERM in the Payment Term input
							oInput.setValue(sSelectedZTERM);
							// Set the description in the new Payment Description field (txtPaymentDesc)
							var oPaymentDescInput;
							if (poFlag === 0) {
								oPaymentDescInput = this.byId("txtPaymentDesc");
							} else if (poFlag === 1) {
								oPaymentDescInput = this.byId("txtPaymentDescwpo");
							} else if (poFlag === 3) {
								oPaymentDescInput = sap.ui.getCore().byId("txtPaymentDescchng");
							}

							oPaymentDescInput.setValue(sSelectedDesc);

							// Update the resultModel with ZTERM and Description
							var oResultModel = oView.getModel("resultModel");
							oResultModel.setProperty("/ZTERM", sSelectedZTERM);
							oResultModel.setProperty("/PaymentDesc", sSelectedDesc);

							// Close the dialog after selection
							this._oTermPaymentDialog.close();
						}.bind(this));

						sap.m.MessageToast.show("Data loaded successfully.");
						this._oTermPaymentDialog.open();
					} else {
						sap.m.MessageToast.show("No data available.");
					}
				}.bind(this),
				error: function(oError) {
					sap.m.MessageToast.show("Error fetching data from OData service.");
				}
			});
		},
		// function called to search payment terms
		onSearchPayTermwpo: function(oEvent) {
			var payTermWpoDlg = oEvent.getSource().getParent();
			var query = oEvent.getParameter("newValue"); // Get the search query
			var binding2 = payTermWpoDlg.getContent()[1].getBinding("items"); // Get the table binding
			// Prepare filters
			var deptFilter = [];
			var filters = [];
			if (query) {
				deptFilter = [new Filter("ZTERM", FilterOperator.Contains, query),
					new sap.ui.model.Filter("TEXT1", sap.ui.model.FilterOperator.Contains, query)
				];
				filters = new sap.ui.model.Filter(deptFilter, false);
			}
			// Apply filters to the binding
			binding2.filter(filters, "Application");
		},

		// Value help request for Business Place 
		onValueHelpRequest2: function(oEvent) {
			var oView = this.getView();
			var oInput = oEvent.getSource();

			// Create the dialog if it doesn't exist for Business Place
			if (!this._oBusinessPlaceDialog) {
				this._oBusinessPlaceDialog = new sap.m.Dialog({
					title: "Select Business Place",
					contentWidth: "50%",
					content: [
						new sap.m.SearchField({
							placeholder: "Search Business Place",
							liveChange: this.onSearchBusPlcwpo.bind(this)
						}),
						new sap.m.Table({
							id: "businessPlaceTable",
							inset: true,
							columns: [
								new sap.m.Column({
									header: new sap.m.Text({
										text: "Company Code"
									})
								}),
								new sap.m.Column({
									header: new sap.m.Text({
										text: "Business Place"
									})
								})
							]
						})
					],
					buttons: [
						new sap.m.Button({
							text: "Close",
							press: function() {
								this._oBusinessPlaceDialog.close();
							}.bind(this)
						})
					]
				});

				oView.addDependent(this._oBusinessPlaceDialog);
			}
			this._oBusinessPlaceDialog.getContent()[0].setValue();
			// Fetch data from OData service and bind it to the table for Business Place
			var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");
			var oTable = this._oBusinessPlaceDialog.getContent()[1]; // Get the table from the dialog
			var afilters = [new Filter("BUKRS", FilterOperator.EQ, this.ccfilter)];
			oModel.read("/BUPLACESet", {
				filters: afilters,
				success: function(oData) {
					if (oData && oData.results && oData.results.length > 0) {
						var otableModel = new sap.ui.model.json.JSONModel();
						otableModel.setData({
							businessPlaces: oData.results
						});

						oTable.setModel(otableModel);
						oTable.bindItems({
							path: "/businessPlaces",
							template: new sap.m.ColumnListItem({
								type: "Active", // Make the row clickable
								cells: [
									new sap.m.Text({
										text: "{BUKRS}"
									}),
									new sap.m.Text({
										text: "{BPLACE}"
									}) // Business Place
								]
							})
						});

						// Add selection event handler
						oTable.attachItemPress(function(oEvent) {
							var oSelectedItem = oEvent.getParameter("listItem");
							var oContext = oSelectedItem.getBindingContext();

							// Get the selected BPLACE value
							var sSelectedBPLACE = oContext.getProperty("BPLACE");

							// Update the Input field and the model directly
							oInput.setValue(sSelectedBPLACE);
							var oResultModel = oView.getModel("resultModel");
							oResultModel.setProperty("/BUPLACE", sSelectedBPLACE);

							// Close the dialog after selection
							this._oBusinessPlaceDialog.close();
						}.bind(this));

						this._oBusinessPlaceDialog.open();
					} else {
						sap.m.MessageToast.show("No data available.");
					}
				}.bind(this),
				error: function(oError) {
					sap.m.MessageToast.show("Error fetching data from OData service.");
				}
			});
		},
		// function to search business place
		onSearchBusPlcwpo: function(oEvent) {
			var busiPlcWpoDlg = oEvent.getSource().getParent();
			var query = oEvent.getParameter("newValue"); // Get the search query
			var binding2 = busiPlcWpoDlg.getContent()[1].getBinding("items"); // Get the table binding
			// Prepare filters
			var deptFilter = [];
			var filters = [];
			if (query) {
				deptFilter = [new Filter("BPLACE", FilterOperator.Contains, query),
					new sap.ui.model.Filter("BUKRS", sap.ui.model.FilterOperator.Contains, query)
				];
				filters = new sap.ui.model.Filter(deptFilter, false);
			}
			// Apply filters to the binding
			binding2.filter(filters, "Application");
		},

		// Value help request for Section Code 
		onValueHelpRequest3: function(oEvent) {
			var oView = this.getView();
			var oInput = oEvent.getSource();

			// Create the dialog if it doesn't exist for Section Code
			if (!this._oSectionCodeDialog) {
				this._oSectionCodeDialog = new sap.m.Dialog({
					title: "Select Section Code",
					contentWidth: "50%",
					content: [
						new sap.m.SearchField({
							placeholder: "Search Section Code",
							liveChange: this.onSearchSectionCodewpo.bind(this)
						}),
						new sap.m.Table({
							id: "sectionCodeTable",
							inset: true,
							columns: [
								new sap.m.Column({
									header: new sap.m.Text({
										text: "Section Code"
									})
								}),
								new sap.m.Column({
									header: new sap.m.Text({
										text: "Description"
									})
								})
							]
						})
					],
					buttons: [
						new sap.m.Button({
							text: "Close",
							press: function() {
								this._oSectionCodeDialog.close();
							}.bind(this)
						})
					]
				});

				// Add the dialog as a dependent to the view
				oView.addDependent(this._oSectionCodeDialog);
			}
			this._oSectionCodeDialog.getContent()[0].setValue();
			// Fetch data from OData service and bind it to the table for Section Code
			var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");
			var oTable = this._oSectionCodeDialog.getContent()[1]; // Get the table from the dialog
			var afilters = [new Filter("BUKRS", FilterOperator.EQ, this.ccfilter)];
			oModel.read("/SECODESet", {
				filters: afilters,
				success: function(oData) {
					if (oData && oData.results && oData.results.length > 0) {
						var oJSONModel = new sap.ui.model.json.JSONModel();
						oJSONModel.setData({
							sectionCodes: oData.results
						});

						oTable.setModel(oJSONModel);
						oTable.bindItems({
							path: "/sectionCodes",
							template: new sap.m.ColumnListItem({
								type: "Active", // Make the row clickable
								cells: [
									new sap.m.Text({
										text: "{SECCODE}"
									}), // Section Code only
									new sap.m.Text({
										text: "{BUKRS}"
									}) // Section Code only
								]
							})
						});

						// Add selection event handler
						oTable.attachItemPress(function(oEvent) {
							var oSelectedItem = oEvent.getParameter("listItem");
							var oContext = oSelectedItem.getBindingContext();

							var sSelectedSECCODE = oContext.getProperty("SECCODE");

							oInput.setValue(sSelectedSECCODE);
							var oResultModel = oView.getModel("resultModel");
							oResultModel.setProperty("/SECTION_CODE", sSelectedSECCODE);

							this._oSectionCodeDialog.close();
						}.bind(this));

						this._oSectionCodeDialog.open();
					} else {
						sap.m.MessageToast.show("No data available.");
					}
				}.bind(this),
				error: function(oError) {
					sap.m.MessageToast.show("Error fetching data from OData service.");
				}
			});
		},
		// function to search section code
		onSearchSectionCodewpo: function(oEvent) {
			var secCodeWpoDlg = oEvent.getSource().getParent();
			var query = oEvent.getParameter("newValue"); // Get the search query
			var binding2 = secCodeWpoDlg.getContent()[1].getBinding("items"); // Get the table binding
			var deptFilter = [];
			var filters = [];
			if (query) {
				deptFilter = [new Filter("SECCODE", FilterOperator.Contains, query)];
				filters = new sap.ui.model.Filter(deptFilter, false);
			}
			binding2.filter(filters, "Application");
		},

		// Value help request for Plant 
		onValueHelpRequestPlant2: function(oEvent) {
			var oView = this.getView();
			var oInput = oEvent.getSource();

			if (!this._oPlantDialog) {
				this._oPlantDialog = new sap.m.Dialog({
					title: "Select Plant",
					contentWidth: "50%",
					content: [
						new sap.m.SearchField({
							placeholder: "Search Plant",
							liveChange: this.onSearchPlant2wpo.bind(this)
						}),
						new sap.m.Table({
							id: "plantTable",
							inset: true,
							columns: [
								new sap.m.Column({
									header: new sap.m.Text({
										text: "Plant"
									})
								}),
								new sap.m.Column({
									header: new sap.m.Text({
										text: "Description"
									})
								})
							]
						})
					],
					buttons: [
						new sap.m.Button({
							text: "Close",
							press: function() {
								this._oPlantDialog.close();
							}.bind(this)
						})
					]
				});

				oView.addDependent(this._oPlantDialog);
			}
			this._oPlantDialog.getContent()[0].setValue();
			var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");

			var oTable = this._oPlantDialog.getContent()[1]; // Get the table from the dialog
			var afilters;
			if (this.ccfilter === "") {
				afilters = [];
			} else {
				afilters = [new Filter("BUKRS", FilterOperator.EQ, this.ccfilter)];
			}
			oModel.read("/PLANTSet", {
				filters: afilters,
				success: function(oData) {
					if (oData && oData.results && oData.results.length > 0) {
						var oJSONModel = new sap.ui.model.json.JSONModel();
						oJSONModel.setData({
							plantSet: oData.results
						});

						oTable.setModel(oJSONModel);
						oTable.bindItems({
							path: "/plantSet",
							template: new sap.m.ColumnListItem({
								type: "Active", // Make the row clickable
								cells: [
									new sap.m.Text({
										text: "{WERKS}"
									}),
									new sap.m.Text({
										text: "{NAME1}"
									})
								]
							})
						});

						// Add selection event handler
						oTable.attachItemPress(function(oEvent) {
							var oSelectedItem = oEvent.getParameter("listItem");
							var oContext = oSelectedItem.getBindingContext();

							// Get the selected BPLACE value
							var sSelectedCode = oContext.getProperty("WERKS");
							this.plant = sSelectedCode;
							// Update the Input field and the model directly
							oInput.setValue(sSelectedCode);
							var oResultModel = oView.getModel("resultModel");
							oResultModel.setProperty("/WERKS", sSelectedCode);
							// Close the dialog after selection
							this._oPlantDialog.close();

							var invval;
							if (poFlag === 1) {
								invval = parseFloat(this.byId("txtInvvaluewpo").getValue());
							} else if (poFlag === 3) {
								invval = parseFloat(sap.ui.getCore().byId("txtInvvaluechng").getValue());
							}

							if (invval > 0) {
								var afilter = [new Filter("InvVal", FilterOperator.EQ, invval),
									new Filter("Werks", FilterOperator.EQ, sSelectedCode)
								];

								odataModel = this.getOwnerComponent().getModel();
								this.fillApprover1(afilter, function() {

								}.bind(this));
							}
						}.bind(this));

						this._oPlantDialog.open();
					} else {
						sap.m.MessageToast.show("No data available.");
					}
				}.bind(this),
				error: function(oError) {
					sap.m.MessageToast.show("Error fetching data from OData service.");
				}
			});
		},
		// function called for searching plant
		onSearchPlant2wpo: function(oEvent) {
			var plantWpoDlg = oEvent.getSource().getParent();
			var query = oEvent.getParameter("newValue"); // Get the search query
			var binding2 = plantWpoDlg.getContent()[1].getBinding("items"); // Get the table binding
			// Prepare filters
			var deptFilter = [];
			var filters = [];
			if (query) {
				deptFilter = [new Filter("WERKS", FilterOperator.Contains, query),
					new sap.ui.model.Filter("NAME1", sap.ui.model.FilterOperator.Contains, query)
				];
				filters = new sap.ui.model.Filter(deptFilter, false);
			}
			binding2.filter(filters, "Application");
		},

		// Value help request for GL Account 
		// onValueHelpRequestGlac: function(oEvent) {
		// 	var oView = this.getView();
		// 	var oInput = oEvent.getSource();
		// 	this.glInput = oInput.getId();
		// 	// Create the dialog if it doesn't exist for Business Place
		// 	if (!this._oGlDialog) {
		// 		this._oGlDialog = new sap.m.Dialog({
		// 			title: "Select GL Account",
		// 			contentWidth: "50%",
		// 			content: [
		// 				new sap.m.SearchField({
		// 					placeholder: "Search GL Account",
		// 					liveChange: this.onSearchGlAcwpo.bind(this)
		// 				}),
		// 				new sap.m.Table({
		// 					id: "glTable",
		// 					inset: true,
		// 					columns: [
		// 						new sap.m.Column({
		// 							header: new sap.m.Text({
		// 								text: "GL Account"
		// 							})
		// 						}),
		// 						new sap.m.Column({
		// 							header: new sap.m.Text({
		// 								text: "Description"
		// 							})
		// 						})
		// 					]
		// 				})
		// 			],
		// 			buttons: [
		// 				new sap.m.Button({
		// 					text: "Close",
		// 					press: function() {
		// 						this._oGlDialog.close();
		// 					}.bind(this)
		// 				})
		// 			]
		// 		});

		// 		oView.addDependent(this._oGlDialog);
		// 	}
		// 	this._oGlDialog.getContent()[0].setValue();
		// 	var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");

		// 	var oTable = this._oGlDialog.getContent()[1]; // Get the table from the dialog
		// 	var afilters = [new Filter("BUKRS", FilterOperator.EQ, this.ccfilter)];
		// 	oModel.read("/GLACCOUNTSet", {
		// 		filters: afilters,
		// 		success: function(oData) {
		// 			if (oData && oData.results && oData.results.length > 0) {
		// 				var oJSONModel = new sap.ui.model.json.JSONModel();
		// 				oJSONModel.setData({
		// 					glacSet: oData.results
		// 				});

		// 				oTable.setModel(oJSONModel);
		// 				oTable.bindItems({
		// 					path: "/glacSet",
		// 					template: new sap.m.ColumnListItem({
		// 						type: "Active", // Make the row clickable
		// 						cells: [
		// 							new sap.m.Text({
		// 								text: "{SAKNR}"
		// 							}),
		// 							new sap.m.Text({
		// 								text: "{TXT50}"
		// 							})
		// 						]
		// 					})
		// 				});

		// 				// Add selection event handler
		// 				oTable.attachItemPress(function(oEvent) {
		// 					var oSelectedItem = oEvent.getParameter("listItem");
		// 					var oContext = oSelectedItem.getBindingContext();

		// 					// Get the selected BPLACE value
		// 					var sSelectedCode = oContext.getProperty("SAKNR");
		// 					if (oInput.getId().includes(this.glInput)) {
		// 						oInput.setValue(sSelectedCode);
		// 					}

		// 					this.glflag = sSelectedCode.startsWith("4");

		// 					this._oGlDialog.close();
		// 				}.bind(this));

		// 				this._oGlDialog.open();
		// 			} else {
		// 				sap.m.MessageToast.show("No data available.");
		// 			}
		// 		}.bind(this),
		// 		error: function(oError) {
		// 			sap.m.MessageToast.show("Error fetching data from OData service.");
		// 		}
		// 	});
		// },commect by aparna 
// 		onValueHelpRequestGlac: function(oEvent) {
//     var oView = this.getView();
//     var oInput = oEvent.getSource();
//     this.glInput = oInput.getId();
    
//     // Create the dialog if it doesn't exist
//     if (!this._oGlDialog) {
//         this._oGlDialog = new sap.m.Dialog({
//             title: "Select GL Account",
//             contentWidth: "50%",
//             content: [
//                 new sap.m.SearchField({
//                     placeholder: "Search GL Account",
//                     liveChange: this.onSearchGlAcwpo.bind(this)
//                 }),
//                 new sap.m.Table({
//                     id: "glTable",
//                     inset: true,
//                     columns: [
//                         new sap.m.Column({
//                             header: new sap.m.Text({
//                                 text: "GL Account"
//                             })
//                         }),
//                         new sap.m.Column({
//                             header: new sap.m.Text({
//                                 text: "Description"
//                             })
//                         })
//                     ]
//                 })
//             ],
//             buttons: [
//                 new sap.m.Button({
//                     text: "Close",
//                     press: function() {
//                         this._oGlDialog.close();
//                     }.bind(this)
//                 })
//             ]
//         });

//         oView.addDependent(this._oGlDialog);
//     }
    
//     // Clear search field
//     this._oGlDialog.getContent()[0].setValue("");
    
//     var oModel = this.getOwnerComponent().getModel();
//     var oTable = this._oGlDialog.getContent()[1];
    
//     // ✅ FILTER: Regular GL Accounts के लिए (Sales GL नहीं)
//     // यदि आपके system में Regular और Sales GL अलग-अलग हैं
//     var afilters = [new Filter("BUKRS", FilterOperator.EQ, this.ccfilter)];
    
//     // Optional: Regular GL Accounts की identification (जैसे 5xxxx, 6xxxx series)
//     // afilters.push(new Filter("SAKNR", FilterOperator.Between, "50000", "69999"));
    
//     oModel.read("/GLACCOUNTSet", {
//         filters: afilters,
//         success: function(oData) {
//             if (oData && oData.results && oData.results.length > 0) {
//                 var oJSONModel = new sap.ui.model.json.JSONModel();
//                 oJSONModel.setData({
//                     glacSet: oData.results
//                 });

//                 oTable.setModel(oJSONModel);
//                 oTable.bindItems({
//                     path: "/glacSet",
//                     template: new sap.m.ColumnListItem({
//                         type: "Active",
//                         cells: [
//                             new sap.m.Text({
//                                 text: "{SAKNR}"
//                             }),
//                             new sap.m.Text({
//                                 text: "{TXT50}"
//                             })
//                         ]
//                     })
//                 });

//                 // ✅ MODIFIED: Add selection event handler
//                 oTable.attachItemPress(function(oEvent) {
//                     var oSelectedItem = oEvent.getParameter("listItem");
//                     var oContext = oSelectedItem.getBindingContext();

//                     // Get the selected GL Account details
//                     var sSelectedCode = oContext.getProperty("SAKNR");
//                     var sSelectedDesc = oContext.getProperty("TXT50");
                    
//                     // ✅ Set the GL Account value
//                     if (oInput.getId().includes(this.glInput)) {
//                         oInput.setValue(sSelectedCode);
//                     }
                    
//                     // ✅ IMPORTANT: Check which field is being filled
//                     var oRow = oInput.getParent();
//                     if (oRow) {
//                         var aCells = oRow.getCells();
//                         var cellIndex = Array.from(aCells).indexOf(oInput);
                        
//                         // ✅ Case 1: MAIN GL ACCOUNT (Column 0 - Expense side)
//                         if (cellIndex === 0) {
//                             // GL Name is at Column 1
//                             var oGLNameField = aCells[1];
//                             if (oGLNameField && oGLNameField.setValue) {
//                                 oGLNameField.setValue(sSelectedDesc || "");
//                                 MessageToast.show("GL Name updated: " + sSelectedDesc);
//                             }
//                         }
//                         // ❌ Case 2: SALES GL ACCOUNT (Column 10) - IGNORE HERE
//                         // Sales GL Account के लिए अलग function होगा
//                         else if (cellIndex === 10) {
//                             // यहाँ कुछ नहीं करें - Sales GL के लिए अलग F4 होगा
//                             MessageToast.show("Sales GL Account selected - Use different F4 help");
//                         }
//                     }
                    
//                     // Original flag logic (unchanged)
//                     this.glflag = sSelectedCode.startsWith("4");

//                     this._oGlDialog.close();
//                 }.bind(this));

//                 this._oGlDialog.open();
//             } else {
//                 sap.m.MessageToast.show("No GL Accounts available.");
//             }
//         }.bind(this),
//         error: function(oError) {
//             sap.m.MessageToast.show("Error fetching GL Accounts data.");
//             console.error("GL Accounts fetch error:", oError);
//         }
//     });
// },
// ✅ MODIFIED: GL Account F4 Help (Expense side) - Sales Company Code से filter करें
onValueHelpRequestGlac: function(oEvent) {
    var oView = this.getView();
    var oInput = oEvent.getSource();
    this.glInput = oInput.getId();
    
    // 🔍 **Step 1: Sales Table से Company Code लें**
    var salesCompanyCode = this._getCurrentSalesCompanyCode();
    
    if (!this._oGlDialog) {
        this._oGlDialog = new sap.m.Dialog({
            title: "Select GL Account",
            contentWidth: "50%",
            content: [
                new sap.m.SearchField({
                    placeholder: "Search GL Account",
                    liveChange: this.onSearchGlAcwpo.bind(this)
                }),
                new sap.m.Table({
                    id: "glTable",
                    inset: true,
                    columns: [
                        new sap.m.Column({
                            header: new sap.m.Text({
                                text: "GL Account"
                            })
                        }),
                        new sap.m.Column({
                            header: new sap.m.Text({
                                text: "Description"
                            })
                        })
                    ]
                })
            ],
            buttons: [
                new sap.m.Button({
                    text: "Close",
                    press: function() {
                        this._oGlDialog.close();
                    }.bind(this)
                })
            ]
        });

        oView.addDependent(this._oGlDialog);
    }
    
    this._oGlDialog.getContent()[0].setValue("");
    var oModel = this.getOwnerComponent().getModel();
    var oTable = this._oGlDialog.getContent()[1];
    
    // ✅ **Step 2: Sales Company Code से filter लगाएं**
    var afilters = [];
    if (salesCompanyCode) {
        afilters.push(new Filter("BUKRS", FilterOperator.EQ, salesCompanyCode));
        MessageToast.show("Using Sales Company Code: " + salesCompanyCode);
    } else {
        // Backup: expense company code
        afilters.push(new Filter("BUKRS", FilterOperator.EQ, this.ccfilter));
    }
    
    oModel.read("/GLACCOUNTSet", {
        filters: afilters,
        success: function(oData) {
            if (oData && oData.results && oData.results.length > 0) {
                var oJSONModel = new sap.ui.model.json.JSONModel();
                oJSONModel.setData({
                    glacSet: oData.results
                });

                oTable.setModel(oJSONModel);
                oTable.bindItems({
                    path: "/glacSet",
                    template: new sap.m.ColumnListItem({
                        type: "Active",
                        cells: [
                            new sap.m.Text({
                                text: "{SAKNR}"
                            }),
                            new sap.m.Text({
                                text: "{TXT50}"
                            })
                        ]
                    })
                });

                // ✅ Selection handler
                oTable.attachItemPress(function(oEvent) {
                    var oSelectedItem = oEvent.getParameter("listItem");
                    var oContext = oSelectedItem.getBindingContext();

                    var sSelectedCode = oContext.getProperty("SAKNR");
                    var sSelectedDesc = oContext.getProperty("TXT50");
                    
                    if (oInput.getId().includes(this.glInput)) {
                        oInput.setValue(sSelectedCode);
                    }
                    
                    // ✅ Auto-fill GL Name
                    var oRow = oInput.getParent();
                    if (oRow) {
                        var aCells = oRow.getCells();
                        var cellIndex = Array.from(aCells).indexOf(oInput);
                        
                        // ✅ Main GL Account (Column 0 - Expense side)
                        if (cellIndex === 0) {
                            var oGLNameField = aCells[1];
                            if (oGLNameField && oGLNameField.setValue) {
                                oGLNameField.setValue(sSelectedDesc || "");
                            }
                        }
                        // ✅ Sales GL Account (Column 10) - ALAG F4 HELP SE HOGI
                        else if (cellIndex === 10) {
                            var oSalesGLDescField = aCells[11];
                            if (oSalesGLDescField && oSalesGLDescField.setValue) {
                                oSalesGLDescField.setValue(sSelectedDesc || "");
                            }
                        }
                    }
                    
                    this.glflag = sSelectedCode.startsWith("4");
                    this._oGlDialog.close();
                }.bind(this));

                this._oGlDialog.open();
            } else {
                sap.m.MessageToast.show("No GL Accounts available.");
            }
        }.bind(this),
        error: function(oError) {
            sap.m.MessageToast.show("Error fetching GL Accounts data.");
        }
    });
},
// onValueHelpRequestGlac: function(oEvent) {
//     var oView = this.getView();
//     var oInput = oEvent.getSource();
//     this.glInput = oInput.getId();
    
//     // Get company code from Table 1 (Sales Table) instead of expense side
//     var salesCompanyCode = "";
//     var oTable1 = this.byId("tblSalesTableWPo");
    
//     if (oTable1 && oTable1.getItems().length > 0) {
//         // Get current row's company code
//         var oRow = oInput.getParent();
//         var aRowCells = oRow.getCells();
        
//         // Find which table row this input belongs to
//         if (oRow.getParent().getId() === "tblSalesTableWPo") {
//             // This is Table 1 header row
//             salesCompanyCode = aRowCells[1].getValue(); // Column 1 is Company Code
//         } else if (oRow.getParent().getId() === "tblSalesTableWpo") {
//             // This is Table 2 line items row
//             // Get company code from corresponding Table 1 row
//             // You may need to maintain a mapping or use the first row of Table 1
//             if (oTable1.getItems().length > 0) {
//                 var headerRow = oTable1.getItems()[0];
//                 salesCompanyCode = headerRow.getCells()[1].getValue();
//             }
//         }
//     }
    
//     // If still no company code, try to get from current selection
//     if (!salesCompanyCode && this.ccfilter) {
//         salesCompanyCode = this.ccfilter;
//     }
    
//     if (!salesCompanyCode) {
//         MessageToast.show("Please select Company Code first in Table 1");
//         return;
//     }
    
//     // Create the dialog if it doesn't exist
//     if (!this._oGlDialog) {
//         this._oGlDialog = new sap.m.Dialog({
//             title: "Select GL Account",
//             contentWidth: "50%",
//             content: [
//                 new sap.m.SearchField({
//                     placeholder: "Search GL Account",
//                     liveChange: this.onSearchGlAcwpo.bind(this)
//                 }),
//                 new sap.m.Table({
//                     id: "glTable",
//                     inset: true,
//                     columns: [
//                         new sap.m.Column({
//                             header: new sap.m.Text({
//                                 text: "GL Account"
//                             })
//                         }),
//                         new sap.m.Column({
//                             header: new sap.m.Text({
//                                 text: "Description"
//                             })
//                         })
//                     ]
//                 })
//             ],
//             buttons: [
//                 new sap.m.Button({
//                     text: "Close",
//                     press: function() {
//                         this._oGlDialog.close();
//                     }.bind(this)
//                 })
//             ]
//         });

//         oView.addDependent(this._oGlDialog);
//     }
    
//     this._oGlDialog.getContent()[0].setValue("");
//     var oModel = this.getOwnerComponent().getModel();
//     var oTable = this._oGlDialog.getContent()[1];
    
//     // ✅ Filter by the SALES company code (from Table 1)
//     var afilters = [new Filter("BUKRS", FilterOperator.EQ, salesCompanyCode)];
    
//     oModel.read("/GLACCOUNTSet", {
//         filters: afilters,
//         success: function(oData) {
//             if (oData && oData.results && oData.results.length > 0) {
//                 var oJSONModel = new sap.ui.model.json.JSONModel();
//                 oJSONModel.setData({
//                     glacSet: oData.results
//                 });

//                 oTable.setModel(oJSONModel);
//                 oTable.bindItems({
//                     path: "/glacSet",
//                     template: new sap.m.ColumnListItem({
//                         type: "Active",
//                         cells: [
//                             new sap.m.Text({
//                                 text: "{SAKNR}"
//                             }),
//                             new sap.m.Text({
//                                 text: "{TXT50}"
//                             })
//                         ]
//                     })
//                 });

//                 // ✅ Selection handler
//                 oTable.attachItemPress(function(oEvent) {
//                     var oSelectedItem = oEvent.getParameter("listItem");
//                     var oContext = oSelectedItem.getBindingContext();

//                     var sSelectedCode = oContext.getProperty("SAKNR");
//                     var sSelectedDesc = oContext.getProperty("TXT50");
                    
//                     if (oInput.getId().includes(this.glInput)) {
//                         oInput.setValue(sSelectedCode);
//                     }
                    
//                     // ✅ Auto-fill GL Name
//                     var oRow = oInput.getParent();
//                     if (oRow) {
//                         var aCells = oRow.getCells();
//                         var cellIndex = Array.from(aCells).indexOf(oInput);
                        
//                         // ✅ Main GL Account (Column 0 - Expense side)
//                         if (cellIndex === 0) {
//                             var oGLNameField = aCells[1];
//                             if (oGLNameField && oGLNameField.setValue) {
//                                 oGLNameField.setValue(sSelectedDesc || "");
//                             }
//                         }
//                         // ✅ Sales GL Account (Column 10) 
//                         else if (cellIndex === 10) {
//                             var oSalesGLDescField = aCells[11];
//                             if (oSalesGLDescField && oSalesGLDescField.setValue) {
//                                 oSalesGLDescField.setValue(sSelectedDesc || "");
//                             }
//                         }
//                     }
                    
//                     this.glflag = sSelectedCode.startsWith("4");
//                     this._oGlDialog.close();
//                 }.bind(this));

//                 this._oGlDialog.open();
//             } else {
//                 sap.m.MessageToast.show("No GL Accounts available for Company Code: " + salesCompanyCode);
//             }
//         }.bind(this),
//         error: function(oError) {
//             sap.m.MessageToast.show("Error fetching GL Accounts data.");
//             console.error("GL Accounts fetch error:", oError);
//         }
//     });
// },
// ✅ **Helper function: Sales Table से current company code लेने के लिए**
_getCurrentSalesCompanyCode: function() {
    var salesCompanyCode = "";
    
    // Table 1 (Header) से company code लें
    var oTable1 = this.byId("tblSalesTableWPo");
    if (oTable1 && oTable1.getItems().length > 0) {
        var currentItem = oTable1.getSelectedItem() || oTable1.getItems()[0];
        if (currentItem) {
            var cells = currentItem.getCells();
            // Column index 1 = Company Code
            salesCompanyCode = cells[1].getValue();
        }
    }
    
    return salesCompanyCode;
},
		// function called for searching gl ac
		onSearchGlAcwpo: function(oEvent) {
			var glacwpoDlg = oEvent.getSource().getParent();
			var query = oEvent.getParameter("newValue"); // Get the search query
			var binding2 = glacwpoDlg.getContent()[1].getBinding("items"); // Get the table binding
			// Prepare filters
			var deptFilter = [];
			var filters = [];
			if (query) {
				deptFilter = [new Filter("SAKNR", FilterOperator.Contains, query),
					new sap.ui.model.Filter("TXT50", sap.ui.model.FilterOperator.Contains, query)
				];
				filters = new sap.ui.model.Filter(deptFilter, false);
			}
			// Apply filters to the binding
			binding2.filter(filters, "Application");
		},

		// Value help request for Cost Center / WBS element
		onValueHelpRequestCostCenter: function(oEvent) {
			var oView = this.getView();
			var oInput = oEvent.getSource();
			this.oInput2 = oInput.getId();
			// Create the dialog if it doesn't exist for Business Place
			if (!this._oCostDialog) {
				this._oCostDialog = new sap.m.Dialog({
					// title: "Select Cost Center",
					title: "Select WBS Element",
					contentWidth: "50%",
					content: [
						new sap.m.SearchField({
							placeholder: "Search WBS Element",
							// placeholder: "Search CostCenter",
							liveChange: this.onSearchcostwpo.bind(this)
						}),
						new sap.m.Table({
							id: "costTable",
							inset: true,
							columns: [
								new sap.m.Column({
									header: new sap.m.Text({
										// text: "Cost Center"
										text: "WBS Element"
									})
								}),
								new sap.m.Column({
									header: new sap.m.Text({
										text: "Description"
									})
								})
							]
						})
					],
					buttons: [
						new sap.m.Button({
							text: "Close",
							press: function() {
								this._oCostDialog.close();
							}.bind(this)
						})
					]
				});

				// Add the dialog as a dependent to the view
				oView.addDependent(this._oCostDialog);
			}
			this._oCostDialog.getContent()[0].setValue();
			// Fetch data from OData service and bind it to the table for Business Place
			var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");

			var oTable = this._oCostDialog.getContent()[1]; // Get the table from the dialog
			var afilters = [new sap.ui.model.Filter("PBUKR", sap.ui.model.FilterOperator.EQ, this.ccfilter)];

			oModel.read("/WBSSet", {
				filters: afilters,
				success: function(oData) {
					if (oData && oData.results && oData.results.length > 0) {
						var ocostModel = new sap.ui.model.json.JSONModel();
						ocostModel.setData({
							costSet: oData.results
						});

						oTable.setModel(ocostModel);
						oTable.bindItems({
							path: "/costSet",
							template: new sap.m.ColumnListItem({
								type: "Active", // Make the row clickable
								cells: [
									new sap.m.Text({
										text: "{PSPNR}"
											// text: "{KOSTL}"
									}),
									new sap.m.Text({
										text: "{POSTU}"
											// text: "{KTEXT}"
									})
								]
							})
						});

						// Add selection event handler
						oTable.attachItemPress(function(oEvent) {

							var oSelectedItem = oEvent.getParameter("listItem");
							var oContext = oSelectedItem.getBindingContext();

							// var sSelectedCode = oContext.getProperty("KOSTL");
							var sSelectedCode = oContext.getProperty("PSPNR");
							// this.ccname = oContext.getProperty("KTEXT");

							if (oInput.getId().includes(this.oInput2)) {
								oInput.setValue(sSelectedCode);
							}

							var oResultModel = oView.getModel("resultModel");
							oResultModel.setProperty("/PSPNR", sSelectedCode);
							this.glflag = false;
							this._oCostDialog.close();
						}.bind(this));

						this._oCostDialog.open();
					} else {
						sap.m.MessageToast.show("No data available.");
					}
				}.bind(this),
				error: function(oError) {
					sap.m.MessageToast.show("Error fetching data from OData service.");
				}
			});
		},
		// function to search for  wbs element
		onSearchcostwpo: function(oEvent) {
			var costCenterwpoDlg = oEvent.getSource().getParent();
			var query = oEvent.getParameter("newValue"); // Get the search query
			var binding2 = costCenterwpoDlg.getContent()[1].getBinding("items"); // Get the table binding
			// Prepare filters
			var deptFilter = [];
			var filters = [];
			if (query) {
				deptFilter = [new Filter("PSPNR", FilterOperator.Contains, query),
					new sap.ui.model.Filter("POSTU", sap.ui.model.FilterOperator.Contains, query)
				];
				filters = new sap.ui.model.Filter(deptFilter, false);
			}
			// Apply filters to the binding
			binding2.filter(filters, "Application");
		},

		// Value help request for Tax Code on without PO create screen
		// onValueHelpRequestTaxCode: function(oEvent) {
		// 	var oView = this.getView();
		// 	var oInput = oEvent.getSource();
		// 	this.oInput = oInput.getId();
		// 	// Create the dialog if it doesn't exist for Business Place

		// 	if (!this._oTaxCodeDialog) {
		// 		this._oTaxCodeDialog = new sap.m.Dialog({
		// 			title: "Select Tax Code",
		// 			contentWidth: "50%",
		// 			content: [
		// 				new sap.m.SearchField({
		// 					placeholder: "Search Tax Code",
		// 					liveChange: this.onSearchtaxCodewpo.bind(this)
		// 				}),
		// 				new sap.m.Table({
		// 					id: "tcTable",
		// 					inset: true,
		// 					columns: [
		// 						new sap.m.Column({
		// 							header: new sap.m.Text({
		// 								text: "Tax Code"
		// 							})
		// 						}),
		// 						new sap.m.Column({
		// 							header: new sap.m.Text({
		// 								text: "Description"
		// 							})
		// 						}),
		// 						new sap.m.Column({
		// 							header: new sap.m.Text({
		// 								text: "Rate"
		// 							})
		// 						})
		// 					]
		// 				})
		// 			],
		// 			buttons: [
		// 				new sap.m.Button({
		// 					text: "Close",
		// 					press: function() {
		// 						this._oTaxCodeDialog.close();
		// 					}.bind(this)
		// 				})
		// 			]
		// 		});

		// 		// Add the dialog as a dependent to the view
		// 		oView.addDependent(this._oTaxCodeDialog);
		// 	}
		// 	this._oTaxCodeDialog.getContent()[0].setValue();
		// 	// Fetch data from OData service and bind it to the table for Business Place
		// 	var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");
		// 	var oTable = this._oTaxCodeDialog.getContent()[1]; // Get the table from the dialog

		// 	oModel.read("/Tax_codeSet", {
		// 		success: function(oData) {
		// 			if (oData && oData.results && oData.results.length > 0) {
		// 				var otaxModel = new sap.ui.model.json.JSONModel();
		// 				otaxModel.setData({
		// 					tcs: oData.results
		// 				});
		// 				oTable.setModel(otaxModel);

		// 				oTable.bindItems({
		// 					path: "/tcs",
		// 					template: new sap.m.ColumnListItem({
		// 						type: "Active", // Make the row clickable
		// 						cells: [
		// 							new sap.m.Text({
		// 								text: "{MWSKZ}"
		// 							}),
		// 							new sap.m.Text({
		// 								text: "{TEXT1}"
		// 							}),
		// 							new sap.m.Text({
		// 								text: "{Rate}"
		// 							})
		// 						]
		// 					})
		// 				});

		// 				// Add selection event handler
		// 				oTable.attachItemPress(function(oEvent) {
		// 					var oSelectedItem = oEvent.getParameter("listItem");
		// 					var oContext = oSelectedItem.getBindingContext();

		// 					var tctbl = oEvent.getSource();

		// 					var sSelectedCode = oContext.getProperty("MWSKZ");
		// 					this.rate = oContext.getProperty("Rate");
		// 					// Update the Input field and the model directly
		// 					if (oInput.getId().includes(this.oInput)) {
		// 						oInput.setValue(sSelectedCode);
		// 						// if condion checks foe only invoices and not credit note

		// 						var totalRate = 0;
		// 						var items = tctbl.getItems();
		// 						items.forEach(function(oItem) {
		// 							if (oItem.getCells()[0].getText() === sSelectedCode) {
		// 								totalRate = totalRate + parseFloat(oItem.getCells()[2].getText());
		// 							}
		// 						}.bind(this));
		// 						this.rate = totalRate;
		// 						console.log(totalRate + "," + sSelectedCode + this.doctype);
		// 						if (this.doctype !== "KG") {
		// 							if (poFlag === 1 || poFlag === 3) {
		// 								oInput.getParent().getCells()[11].setValue(this.rate);
		// 							}
		// 							if (poFlag === 0) {
		// 								oInput.getParent().getCells()[19].setText(this.rate); // hidden newrate column in create po table
		// 							}
		// 							if (poFlag === 5) {

		// 								oInput.getParent().getCells()[3].setValue(this.rate);
		// 							}
		// 						} else {
		// 							// if (poFlag === 3 || poFlag === 5) {
		// 							oInput.getParent().getCells()[3].setValue(this.rate);
		// 							// }
		// 						}
		// 					}
		// 					if (poFlag === 3) {
		// 						this.calculateTotalWithUnplannedCost();
		// 					}
		// 					this._oTaxCodeDialog.close();
		// 				}.bind(this));

		// 				this._oTaxCodeDialog.open();
		// 			} else {
		// 				sap.m.MessageToast.show("No data available.");
		// 			}
		// 		}.bind(this),
		// 		error: function(oError) {
		// 			sap.m.MessageToast.show("Error fetching data from OData service.");
		// 		}
		// 	});
		// },
		// function called for searching tax code
// 			onValueHelpRequestTaxCode: function(oEvent) {
// 			var oView = this.getView();
// 			var oInput = oEvent.getSource();
// 			this.oInput = oInput.getId();
// 			// Create the dialog if it doesn't exist for Business Place

// 			if (!this._oTaxCodeDialog) {
// 				this._oTaxCodeDialog = new sap.m.Dialog({
// 					title: "Select Tax Code",
// 					contentWidth: "50%",
// 					content: [
// 						new sap.m.SearchField({
// 							placeholder: "Search Tax Code",
// 							liveChange: this.onSearchtaxCodewpo.bind(this)
// 						}),
// 						new sap.m.Table({
// 							id: "tcTable",
// 							inset: true,
// 							columns: [
// 								new sap.m.Column({
// 									header: new sap.m.Text({
// 										text: "Tax Code"
// 									})
// 								}),
// 								new sap.m.Column({
// 									header: new sap.m.Text({
// 										text: "Description"
// 									})
// 								}),
// 								new sap.m.Column({
// 									header: new sap.m.Text({
// 										text: "Rate"
// 									})
// 								})
// 							]
// 						})
// 					],
// 					buttons: [
// 						new sap.m.Button({
// 							text: "Close",
// 							press: function() {
// 								this._oTaxCodeDialog.close();
// 							}.bind(this)
// 						})
// 					]
// 				});

// 				// Add the dialog as a dependent to the view
// 				oView.addDependent(this._oTaxCodeDialog);
// 			}
// 			this._oTaxCodeDialog.getContent()[0].setValue();
// 			// Fetch data from OData service and bind it to the table for Business Place
// 			var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");
// 			var oTable = this._oTaxCodeDialog.getContent()[1]; // Get the table from the dialog

// 			oModel.read("/Tax_codeSet", {
// 				success: function(oData) {
// 					if (oData && oData.results && oData.results.length > 0) {
// 						var otaxModel = new sap.ui.model.json.JSONModel();
// 						otaxModel.setData({
// 							tcs: oData.results
// 						});
// 						oTable.setModel(otaxModel);

// 						oTable.bindItems({
// 							path: "/tcs",
// 							template: new sap.m.ColumnListItem({
// 								type: "Active", // Make the row clickable
// 								cells: [
// 									new sap.m.Text({
// 										text: "{MWSKZ}"
// 									}),
// 									new sap.m.Text({
// 										text: "{TEXT1}"
// 									}),
// 									new sap.m.Text({
// 										text: "{Rate}"
// 									})
// 								]
// 							})
// 						});

// 						// Add selection event handler
// 					oTable.attachItemPress(function(oEvent) {
//     var oSelectedItem = oEvent.getParameter("listItem");
//     var oContext = oSelectedItem.getBindingContext();

//     var tctbl = oEvent.getSource();

//     var sSelectedCode = oContext.getProperty("MWSKZ");
//     this.rate = oContext.getProperty("Rate");
//     // Update the Input field and the model directly
//     if (oInput.getId().includes(this.oInput)) {
//         oInput.setValue(sSelectedCode);
//         // if condion checks foe only invoices and not credit note

//         var totalRate = 0;
//         var items = tctbl.getItems();
//         items.forEach(function(oItem) {
//             if (oItem.getCells()[0].getText() === sSelectedCode) {
//                 totalRate = totalRate + parseFloat(oItem.getCells()[2].getText());
//             }
//         }.bind(this));
  

//         this.rate = totalRate;
//         console.log(totalRate + "," + sSelectedCode + this.doctype);
//         if (this.doctype !== "KG") {
//             if (poFlag === 1 || poFlag === 3) {
//                 oInput.getParent().getCells()[11].setValue(this.rate);
//             }
//             if (poFlag === 0) {
//                 oInput.getParent().getCells()[19].setText(this.rate); // hidden newrate column in create po table
//                 // ADD THIS LINE - આ લાઇન ઉમેરો
//                 this.recalculateTotal();
//             }
//             if (poFlag === 5) {
//                 oInput.getParent().getCells()[3].setValue(this.rate);
//             }
//         } else {
//             oInput.getParent().getCells()[3].setValue(this.rate);
//         }
//     }
//     if (poFlag === 3) {
//         this.calculateTotalWithUnplannedCost();
//     }
//     this._oTaxCodeDialog.close();
// }.bind(this));

// 						this._oTaxCodeDialog.open();
// 					} else {
// 						sap.m.MessageToast.show("No data available.");
// 					}
// 				}.bind(this),
// 				error: function(oError) {
// 					sap.m.MessageToast.show("Error fetching data from OData service.");
// 				}
// 			});
// 		},
onValueHelpRequestTaxCode: function(oEvent) {
    var oView = this.getView();
    var oInput = oEvent.getSource();
    this.oInput = oInput.getId();

    if (!this._oTaxCodeDialog) {
        this._oTaxCodeDialog = new sap.m.Dialog({
            title: "Select Tax Code",
            contentWidth: "50%",
            content: [
                new sap.m.SearchField({
                    placeholder: "Search Tax Code",
                    liveChange: this.onSearchtaxCodewpo.bind(this)
                }),
                new sap.m.Table({
                    id: "tcTable",
                    inset: true,
                    columns: [
                        new sap.m.Column({
                            header: new sap.m.Text({
                                text: "Tax Code"
                            })
                        }),
                        new sap.m.Column({
                            header: new sap.m.Text({
                                text: "Description"
                            })
                        }),
                        new sap.m.Column({
                            header: new sap.m.Text({
                                text: "Rate"
                            })
                        })
                    ]
                })
            ],
            buttons: [
                new sap.m.Button({
                    text: "Close",
                    press: function() {
                        this._oTaxCodeDialog.close();
                    }.bind(this)
                })
            ]
        });

        oView.addDependent(this._oTaxCodeDialog);
    }
    
    this._oTaxCodeDialog.getContent()[0].setValue();
    
    var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");
    var oTable = this._oTaxCodeDialog.getContent()[1];

    oModel.read("/Tax_codeSet", {
        success: function(oData) {
            if (oData && oData.results && oData.results.length > 0) {
                var otaxModel = new sap.ui.model.json.JSONModel();
                otaxModel.setData({
                    tcs: oData.results
                });
                oTable.setModel(otaxModel);

                oTable.bindItems({
                    path: "/tcs",
                    template: new sap.m.ColumnListItem({
                        type: "Active",
                        cells: [
                            new sap.m.Text({
                                text: "{MWSKZ}"
                            }),
                            new sap.m.Text({
                                text: "{TEXT1}"
                            }),
                            new sap.m.Text({
                                text: "{Rate}"
                            })
                        ]
                    })
                });

                oTable.attachItemPress(function(oEvent) {
                    var oSelectedItem = oEvent.getParameter("listItem");
                    var oContext = oSelectedItem.getBindingContext();
                    var tctbl = oEvent.getSource();
                    var sSelectedCode = oContext.getProperty("MWSKZ");
                    this.rate = oContext.getProperty("Rate");
                    
                    if (oInput.getId().includes(this.oInput)) {
                        oInput.setValue(sSelectedCode);

                        var totalRate = 0;
                        var items = tctbl.getItems();
                        items.forEach(function(oItem) {
                            if (oItem.getCells()[0].getText() === sSelectedCode) {
                                totalRate = totalRate + parseFloat(oItem.getCells()[2].getText());
                            }
                        }.bind(this));
                        
                        this.rate = totalRate;
                        
                        if (this.doctype !== "KG") {
                            if (poFlag === 1 || poFlag === 3) {
                                oInput.getParent().getCells()[11].setValue(this.rate);
                            }
                            if (poFlag === 0) {
                                oInput.getParent().getCells()[19].setText(this.rate);
                                // ✅ CRITICAL: Recalculate total after setting delivery tax code
                                this.recalculateTotal();
                            }
                            if (poFlag === 5) {
                                oInput.getParent().getCells()[3].setValue(this.rate);
                            }
                        } else {
                            oInput.getParent().getCells()[3].setValue(this.rate);
                        }
                    }
                    
                    if (poFlag === 3) {
                        this.calculateTotalWithUnplannedCost();
                    }
                    
                    this._oTaxCodeDialog.close();
                }.bind(this));

                this._oTaxCodeDialog.open();
            } else {
                sap.m.MessageToast.show("No data available.");
            }
        }.bind(this),
        error: function(oError) {
            sap.m.MessageToast.show("Error fetching data from OData service.");
        }
    });
},
		// function called for searching tax code
		onSearchtaxCodewpo: function(oEvent) {
			var taxCodeWpoDlg = oEvent.getSource().getParent();
			var query = oEvent.getParameter("newValue"); // Get the search query
			var binding2 = taxCodeWpoDlg.getContent()[1].getBinding("items"); // Get the table binding
			// Prepare filters
			var deptFilter = [];
			var filters = [];
			if (query) {
				deptFilter = [new Filter("MWSKZ", FilterOperator.Contains, query)];
				filters = new sap.ui.model.Filter(deptFilter, false);
			}
			// Apply filters to the binding
			binding2.filter(filters, "Application");
			var items = taxCodeWpoDlg.getContent()[1].getItems();
			var totalRate = 0;
			items.forEach(function(oItem) {
				totalRate = totalRate + parseFloat(oItem.getCells()[2].getText());
			}.bind(this));
			this.rate = totalRate;
		},

		// Value help request for HSN Code
		onValueHelpRequestHsnCode: function(oEvent) {
			var oView = this.getView();
			var oInput = oEvent.getSource();
			this.hsnInput = oInput.getId();

			if (!this._oHsnCodeDialog) {
				this._oHsnCodeDialog = new sap.m.Dialog({
					title: "Select HSN Code",
					contentWidth: "50%",
					content: [
						new sap.m.SearchField({
							placeholder: "Search HSN Code",
							liveChange: this.onSearchHsnCodewpo.bind(this)
						}),
						new sap.m.Table({
							id: "hsnTable",
							inset: true,
							columns: [
								new sap.m.Column({
									header: new sap.m.Text({
										text: "HSN Code"
									})
								}),
								new sap.m.Column({
									header: new sap.m.Text({
										text: "Description"
									})
								})
							]
						})
					],
					buttons: [
						new sap.m.Button({
							text: "Close",
							press: function() {
								this._oHsnCodeDialog.close();
							}.bind(this)
						})
					]
				});

				// Add the dialog as a dependent to the view
				oView.addDependent(this._oHsnCodeDialog);
			}
			this._oHsnCodeDialog.getContent()[0].setValue();
			// Fetch data from OData service and bind it to the table for Business Place
			var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");
			var oTable = this._oHsnCodeDialog.getContent()[1]; // Get the table from the dialog

			oModel.read("/HSNCODESet", {
				success: function(oData) {
					if (oData && oData.results && oData.results.length > 0) {
						var oJSONModel = new sap.ui.model.json.JSONModel();
						oJSONModel.setData({
							hcs: oData.results
						});

						oTable.setModel(oJSONModel);
						oTable.bindItems({
							path: "/hcs",
							template: new sap.m.ColumnListItem({
								type: "Active", // Make the row clickable
								cells: [
									new sap.m.Text({
										text: "{STEUC}"
									}),
									new sap.m.Text({
										text: "{TEXT1}"
									})
								]
							})
						});

						// Add selection event handler
						oTable.attachItemPress(function(oEvent) {
							var oSelectedItem = oEvent.getParameter("listItem");
							var oContext = oSelectedItem.getBindingContext();

							var sSelectedCode = oContext.getProperty("STEUC");

							// Update the Input field and the model directly
							if (oInput.getId().includes(this.hsnInput)) {
								oInput.setValue(sSelectedCode);
							}

							this._oHsnCodeDialog.close();
						}.bind(this));

						this._oHsnCodeDialog.open();
					} else {
						sap.m.MessageToast.show("No data available.");
					}
				}.bind(this),
				error: function(oError) {
					sap.m.MessageToast.show("Error fetching data from OData service.");
				}
			});
		},
		// function called for searching tax codes
		onSearchHsnCodewpo: function(oEvent) {
			var hsnCodeWpoDlg = oEvent.getSource().getParent();
			var query = oEvent.getParameter("newValue"); // Get the search query
			var binding2 = hsnCodeWpoDlg.getContent()[1].getBinding("items"); // Get the table binding
			// Prepare filters
			var deptFilter = [];
			var filters = [];
			if (query) {
				deptFilter = [new Filter("STEUC", FilterOperator.Contains, query),
					new sap.ui.model.Filter("TEXT1", sap.ui.model.FilterOperator.Contains, query)
				];
				filters = new sap.ui.model.Filter(deptFilter, false);
			}
			// Apply filters to the binding
			binding2.filter(filters, "Application");
		},

		// Value help request for Company Code on without PO create screen
		onValueHelpRequestCC: function(oEvent) {
			var oView = this.getView();
			var oInput = oEvent.getSource();

			// Create the dialog if it doesn't exist for Business Place
			if (!this._oCompanyCodeDialog) {
				this._oCompanyCodeDialog = new sap.m.Dialog({
					title: "Select Company Code",
					contentWidth: "50%",
					content: [
						new sap.m.SearchField({
							placeholder: "Search for Company Code",
							liveChange: this.onSearchcompanyCodewpo.bind(this)
						}),
						new sap.m.Table({
							id: "ccTable",
							inset: true,
							columns: [
								new sap.m.Column({
									header: new sap.m.Text({
										text: "CompanyCode"
									})
								}),
								new sap.m.Column({
									header: new sap.m.Text({
										text: "Description"
									})
								})
							]
						})
					],
					buttons: [
						new sap.m.Button({
							text: "Close",
							press: function() {
								this._oCompanyCodeDialog.close();
							}.bind(this)
						})
					]
				});

				// Add the dialog as a dependent to the view
				oView.addDependent(this._oCompanyCodeDialog);
			}

			this._oCompanyCodeDialog.getContent()[0].setValue();
			// Fetch data from OData service and bind it to the table for Business Place
			var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");
			var oTable = this._oCompanyCodeDialog.getContent()[1]; // Get the table from the dialog

			oModel.read("/COMPANYCODESet", {
				success: function(oData) {
					if (oData && oData.results && oData.results.length > 0) {
						var oJSONModel = new sap.ui.model.json.JSONModel();
						oJSONModel.setData({
							ccs: oData.results
						});

						oTable.setModel(oJSONModel);
						oTable.bindItems({
							path: "/ccs",
							template: new sap.m.ColumnListItem({
								type: "Active", // Make the row clickable
								cells: [
									new sap.m.Text({
										text: "{BUKRS}"
									}), //Company Code
									new sap.m.Text({
										text: "{BUTXT}"
									}) //Company Name
								]
							})
						});

						// Add selection event handler
						oTable.attachItemPress(function(oEvent) {
							var oSelectedItem = oEvent.getParameter("listItem");
							var oContext = oSelectedItem.getBindingContext();

							// Get the selected BPLACE value
							var sSelectedBukrs = oContext.getProperty("BUKRS");
							var coName = oContext.getProperty("BUTXT");
							// Update the Input field and the model directly
							oInput.setValue(sSelectedBukrs);
							this.ccfilter = sSelectedBukrs;
							var oResultModel;
							// updating invoice without PO screen
							if (poFlag === 1) {
								oResultModel = oView.getModel("resultModel");
								oResultModel.setProperty("/BUKRS", sSelectedBukrs);
								this.byId("txtcompcodewpo").setValue(oContext.getProperty("BUTXT"));

								this.byId("obusinessplacewpo").setValue();
								this.byId("oseccodewpo").setValue();
								this.byId("txtsuppnamewpo").setValue();
								this.byId("txtsuppname1wpo").setValue();

								this.byId("txtPlantwpo").setValue("");
								this.byId("txtgstnowpo").setValue("");
								this.byId("txtmsmewpo").setValue("");
								this.byId("txtgstlocwpo").setValue("");
								this.byId("txtbankAcwpo").setValue("");
								this.byId("txtAcHoderwpo").setValue("");
								this.byId("txtIfscwpo").setValue("");
								this.byId("txtunadjustedwpo").setValue("");
							}
							// updating change screen
							else if (poFlag === 3) {

								oResultModel = oView.getModel("resultModel1");
								oResultModel.setProperty("/Header/Bukrs", sSelectedBukrs);
								sap.ui.getCore().byId("txtPlantchg").setValue("");
								sap.ui.getCore().byId("txtcompanychng").setValue(coName);
								sap.ui.getCore().byId("obusinessplacechng").setValue();
								sap.ui.getCore().byId("oseccodechng").setValue();

								sap.ui.getCore().byId("txtsuppnamechng").setValue();
								sap.ui.getCore().byId("txtgstnochng").setValue("");
								sap.ui.getCore().byId("txtmsmechng").setValue("");
								sap.ui.getCore().byId("txtgstlocchng").setValue("");
								sap.ui.getCore().byId("txtbankAcchg").setValue("");

								sap.ui.getCore().byId("txtAcHoderchg").setValue("");
								sap.ui.getCore().byId("txtIfscchg").setValue("");
								sap.ui.getCore().byId("txtunadjustedchng").setValue();

							}
							// updating down payment screen
							else if (poFlag === 4) {
								oResultModel = oView.getModel("resultModel");
								oResultModel.setProperty("/BUKRS", sSelectedBukrs);

								this.byId("inpBusiPl").setValue();
								this.byId("inpSecCode").setValue();
								this.byId("inpVendorCode").setValue();
								this.byId("inpPlant").setValue();
								this.byId("inpbankAc").setValue("");
								this.byId("inpAcHoder").setValue("");
								this.byId("inpIfsc").setValue("");

								this.byId("inpBusiPlch").setValue();
								this.byId("inpSecCodech").setValue();
								this.byId("inpVendorCodech").setValue();
								this.byId("inpVendorNamech").setValue();
								this.byId("inpPlantch").setValue();
								this.byId("inpbankAcch").setValue("");
								this.byId("inpAcHoderch").setValue("");
								this.byId("inpIfscch").setValue("");

								var aTableItems = this.byId("downpaymentreq").getItems();

								// Process both selected and unselected items
								aTableItems.forEach(function(oItem) {
									var oCells = oItem.getCells(); // Get cells of the row
									oCells[2].setValue();
									oCells[3].setValue();
								});
							}
							// updating credit note screen
							else if (poFlag === 5) {
								oResultModel = oView.getModel("resultModel");
								oResultModel.setProperty("/BUKRS", sSelectedBukrs);

								this.byId("obusinessplacecn").setValue();
								this.byId("oseccodecn").setValue();
								this.byId("txtsuppnamecn").setValue();
								this.byId("txtsuppname1cn").setValue();

								this.byId("txtPlantcn").setValue("");
								this.byId("txtgstncn").setValue("");
								this.byId("txtgstloccn").setValue("");
							}
							// Close the dialog after selection
							this._oCompanyCodeDialog.close();
						}.bind(this));

						this._oCompanyCodeDialog.open();
					} else {
						sap.m.MessageToast.show("Not Authorized to access Company Codes");
					}
				}.bind(this),
				error: function(oError) {
					sap.m.MessageToast.show("Error fetching data from OData service.");
				}
			});
		},
		//function to search company code
		onSearchcompanyCodewpo: function(oEvent) {
			var companyCodeWpoDlg = oEvent.getSource().getParent();
			var query = oEvent.getParameter("newValue"); // Get the search query
			var binding2 = companyCodeWpoDlg.getContent()[1].getBinding("items"); // Get the table binding
			// Prepare filters
			var deptFilter = [];
			var filters = [];
			if (query) {
				deptFilter = [new Filter("BUKRS", FilterOperator.Contains, query),
					new sap.ui.model.Filter("BUTXT", sap.ui.model.FilterOperator.Contains, query)
				];
				filters = new sap.ui.model.Filter(deptFilter, false);
			}
			// Apply filters to the binding
			binding2.filter(filters, "Application");
		},

		// Value help request for Department
		onValueHelpRequest4: function(oEvent) {
			var oView = this.getView();
			var oInput = oEvent.getSource();

			// Create the dialog if it doesn't exist for Department/Purchase Group
			if (!this._oDepartmentDialog) {
				this._oDepartmentDialog = new sap.m.Dialog({
					title: "Select Department",
					contentWidth: "50%",
					content: [
						new sap.m.SearchField({
							placeholder: "Search forDepartments",
							liveChange: this.onSearchDeptwpo.bind(this)
						}),
						new sap.m.Table({
							id: "departmentTable",
							inset: true,
							columns: [
								new sap.m.Column({
									header: new sap.m.Text({
										text: "Department Code"
									})
								}),
								new sap.m.Column({
									header: new sap.m.Text({
										text: "Department Name"
									})
								})
							]
						})
					],
					buttons: [
						new sap.m.Button({
							text: "Close",
							press: function() {
								this._oDepartmentDialog.close();
							}.bind(this)
						})
					]
				});

				// Add the dialog as a dependent to the view
				oView.addDependent(this._oDepartmentDialog);
			}
			this._oDepartmentDialog.getContent()[0].setValue();
			// Fetch data from OData service and bind it to the table for Department
			var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");
			var oTable = this._oDepartmentDialog.getContent()[1]; // Get the table from the dialog

			oModel.read("/PURGROUPSet", {
				success: function(oData) {
					if (oData && oData.results && oData.results.length > 0) {
						var oJSONModel = new sap.ui.model.json.JSONModel();
						oJSONModel.setData({
							departments: oData.results
						});

						oTable.setModel(oJSONModel);
						oTable.bindItems({
							path: "/departments",
							template: new sap.m.ColumnListItem({
								type: "Active", // Make the row clickable
								cells: [
									new sap.m.Text({
										text: "{EKGRP}" // Purchase Group
									}),
									new sap.m.Text({
										text: "{EKNAM}" // Department Name
									})
								]
							})
						});

						// Add selection event handler
						oTable.attachItemPress(function(oEvent) {
							var oSelectedItem = oEvent.getParameter("listItem");
							var oContext = oSelectedItem.getBindingContext();

							// Get the selected department name (EKNAM)
							var sSelectedEKNAM = oContext.getProperty("EKNAM");
							this.deptName = oContext.getProperty("EKGRP");
							oInput.setValue(sSelectedEKNAM);

							// Optionally update the model with the department code (EKGRP)
							var oResultModel;
							if (poFlag === 1) {
								oResultModel = oView.getModel("resultModel");
								oResultModel.setProperty("/Header/Department", oContext.getProperty("EKNAM"));
							} else if (poFlag === 3) {
								oResultModel = oView.getModel("resultModel1");
								oResultModel.setProperty("/Header/Department", oContext.getProperty("EKNAM"));
							}

							this._oDepartmentDialog.close();
						}.bind(this));

						this._oDepartmentDialog.open();
					} else {
						sap.m.MessageToast.show("No data available.");
					}
				}.bind(this),
				error: function(oError) {
					sap.m.MessageToast.show("Error fetching data from OData service.");
				}
			});
		},
		//function to search departments
		onSearchDeptwpo: function(oEvent) {
			var deptWpoDlg = oEvent.getSource().getParent();
			var query = oEvent.getParameter("newValue"); // Get the search query
			var binding2 = deptWpoDlg.getContent()[1].getBinding("items"); // Get the table binding
			// Prepare filters
			var deptFilter = [];
			var filters = [];
			if (query) {
				deptFilter = [new Filter("EKGRP", FilterOperator.Contains, query),
					new sap.ui.model.Filter("EKNAM", sap.ui.model.FilterOperator.Contains, query)
				];
				filters = new sap.ui.model.Filter(deptFilter, false);
			}
			// Apply filters to the binding
			binding2.filter(filters, "Application");
		},

		/////////////////////////////////////////////////////// COMMON APPROVER FUNCTIONS FOR ALL SCREENS ////////////////////////

		// function to fill approver1 dropdown
		fillApprover1: function(afilter, callback) {
			console.log(afilter);
			var app1Model = new JSONModel();
			var aData = {
				APPROVER1Set: []
			};
			odataModel.read("/APPROVER1Set", {
				filters: afilter,
				success: function(oData) {
					if (oData.results.length === 0 && poFlag === 1) {
						sap.m.MessageToast.show("Cannot fetch Approvers");
						return;
					}
					for (var x = 0; x < oData.results.length; x++) {
						aData.APPROVER1Set.push({
							APPROVER_1: oData.results[x].APPROVER_1
						});
					}
					app1Model.setData(aData);
				},
				error: function(oError) {
					sap.m.MessageToast.show("Error fetching Approver1 items");
					app1Model.setData(aData);
				}
			});
			// setting data in respective dropdown boxes for all screens
			if (poFlag === 0) {
				this.byId("comboApprover1").setModel(app1Model);
				this.byId("comboApprover1").setSelectedKey(null);
			} else if (poFlag === 1) {
				this.byId("comboApprover1wpo").setModel(app1Model);
				this.byId("comboApprover1wpo").setSelectedKey(null);
			} else if (poFlag === 3) {
				sap.ui.getCore().byId("comboApprover1chng").setModel(app1Model);
				sap.ui.getCore().byId("comboApprover1chng").setSelectedKey(null);
			} else if (poFlag === 4) {
				this.byId("zcomboApprover1req").setModel(app1Model);
				this.byId("zcomboApprover1req").setSelectedKey(null);
			} else if (poFlag === 5) {
				this.byId("comboApprover1cn").setModel(app1Model);
				this.byId("comboApprover1cn").setSelectedKey(null);
			}
			this.fillApprover2(afilter);
			if (typeof callback === "function") {
				callback();
			}
		},

		// function to fill approver2 dropdown
		fillApprover2: function(afilter) {
			var aModel = new JSONModel();
			var aData = {
				APPROVER2Set: []
			};
			odataModel.read("/APPROVER2Set", {
				filters: afilter,
				success: function(oData) {
					for (var x = 0; x < oData.results.length; x++) {
						aData.APPROVER2Set.push({
							APPROVER_2: oData.results[x].APPROVER_2
						});
					}
					aModel.setData(aData);
				},
				error: function(oError) {
					sap.m.MessageToast.show("Error fetching line items");
					aModel.setData(aData);
				}
			});

			// setting data in respective dropdown boxes for all screens
			if (poFlag === 0) {
				this.byId("comboApprover2").setModel(aModel);
				this.byId("comboApprover2").setSelectedKey(null);
			} else if (poFlag === 1) {
				this.byId("comboApprover2wpo").setModel(aModel);
				this.byId("comboApprover2wpo").setSelectedKey(null);
			} else if (poFlag === 3) {
				sap.ui.getCore().byId("comboApprover2chng").setModel(aModel);
				sap.ui.getCore().byId("comboApprover2chng").setSelectedKey(null);
			} else if (poFlag === 4) {
				this.byId("zcomboApprover2req").setModel(aModel);
				this.byId("zcomboApprover2req").setSelectedKey(null);
			} else if (poFlag === 5) {
				this.byId("comboApprover2cn").setModel(aModel);
				this.byId("comboApprover2cn").setSelectedKey(null);
			}
			this.fillApprover3(afilter);
		},

		// function to fill approver3 dropdown
		fillApprover3: function(afilter) {
			var aModel = new JSONModel();
			var aData = {
				APPROVER3Set: []
			};
			var length = 0;
			this.app3len = length;
			odataModel.read("/APPROVER3Set", {
				filters: afilter,
				success: function(oData) {
					length = oData.results.length;
					for (var x = 0; x < oData.results.length; x++) {
						aData.APPROVER3Set.push({
							APPROVER_3: oData.results[x].APPROVER_3
						});
					}
					aModel.setData(aData);
					var selkey;
					var selkey2;
					var selkey3;

					// set existing approvers for change screen
					var app1items, app2items, app3items, app1, app2, app3;
					if (poFlag === 3) {
						app1 = sap.ui.getCore().byId("comboApprover1chng");
						app2 = sap.ui.getCore().byId("comboApprover2chng");
						app3 = sap.ui.getCore().byId("comboApprover3chng");
					} else if (dpedit === 1) {
						app1 = this.byId("zcomboApprover1req");
						app2 = this.byId("zcomboApprover2req");
						app3 = this.byId("zcomboApprover3req");
					}
					if (poFlag === 3 || dpedit === 1) {
						app1items = app1.getItems();
						app2items = app2.getItems();
						app3items = app3.getItems();
						app1items.forEach(function(oItem) {
							if (oItem.getText() === this.app1) {

								selkey = oItem.getKey();
							}
						}.bind(this));
						app2items.forEach(function(oItem) {
							if (oItem.getText() === this.app2) {
								selkey2 = oItem.getKey();
							}
						}.bind(this));
						app3items.forEach(function(oItem) {
							if (oItem.getText() === this.app3) {
								selkey3 = oItem.getKey();
							}
						}.bind(this));
						app1.setSelectedKey(selkey);
						app2.setSelectedKey(selkey2);
						app3.setSelectedKey(selkey3);
					}

					// setting required property for controls if approvers are found for level 3
					if (poFlag === 0) {
						if (length === 0) {
							this.byId("comboApprover3").setRequired(false);
						} else {
							this.byId("comboApprover3").setRequired(true);
						}
					} else if (poFlag === 1) {
						if (length === 0) {
							this.byId("comboApprover3wpo").setRequired(false);
						} else {
							this.byId("comboApprover3wpo").setRequired(true);
						}
					} else if (poFlag === 3) {
						if (length === 0) {
							sap.ui.getCore().byId("comboApprover3chng").setRequired(false);
						} else {
							sap.ui.getCore().byId("comboApprover3chng").setRequired(true);
						}
					} else if (poFlag === 4) {
						if (length === 0) {
							this.byId("zcomboApprover3req").setRequired(false);
						} else {
							this.byId("zcomboApprover3req").setRequired(true);
						}
					}

				}.bind(this),
				error: function(oError) {
					sap.m.MessageToast.show("Error fetching line items");
					aModel.setData(aData);
				}
			});
			// setting data in respective dropdown boxes for all screens
			if (poFlag === 0) {
				this.byId("comboApprover3").setModel(aModel);
				this.byId("comboApprover3").setSelectedKey(null);

			} else if (poFlag === 1) {
				this.byId("comboApprover3wpo").setModel(aModel);
				this.byId("comboApprover3wpo").setSelectedKey(null);

			} else if (poFlag === 3) {
				sap.ui.getCore().byId("comboApprover3chng").setModel(aModel);
				sap.ui.getCore().byId("comboApprover3chng").setSelectedKey(null);
			} else if (poFlag === 4) {
				this.byId("zcomboApprover3req").setModel(aModel);
				this.byId("zcomboApprover3req").setSelectedKey(null);
			} else if (poFlag === 5) {
				this.byId("comboApprover3cn").setModel(aModel);
				this.byId("comboApprover3cn").setSelectedKey(null);
			}
		},

		////////////////////////////// COMMONT ATTACHMENT UPLOAD/ DOWNLOAD ///////////////////////////////////

		// function to fetch list of files uploaded for the current document
		getAttachment2: function(oEvent) {
			var attachModel = this.getOwnerComponent().getModel("attachModel");
			var path = "/ZSMSet";
			if (poFlag === 4) {
				attachModel = this.getOwnerComponent().getModel("fiattachModel");
				path = "/ZDOWNATTCHSet";
			}
			attachModel.setHeaders({
				"X-REQUESTED-WITH": "X"
			});
			var adata = {
				results: []
			};
			var attfilter = [new Filter("INV_NO", FilterOperator.EQ, this.createdDoc)];

			attachModel.read(path, {
				filters: attfilter,
				success: function(oData) {
					if (oData.results.length > 0) {
						adata.results = oData.results;
					}
					oAttachModel.setData(adata);
					if (poFlag === 1) {
						this.byId("Attach_list_wpo").setModel(oAttachModel);
					} else if (poFlag === 0) {
						this.byId("Attach_list").setModel(oAttachModel);
					} else if (poFlag === 3) {
						sap.ui.getCore().byId("Attach_list_chg").setModel(oAttachModel);
					} else if (poFlag === 4) {
						this.byId("Attach_listreq").setModel(oAttachModel);
					} else if (poFlag === 5) {
						this.byId("Attach_list_cn").setModel(oAttachModel);
					}

				}.bind(this),
				error: function(oError) {
					sap.m.MessageToast.show("Error fetching attachment items");
				}
			});
		},

		// function to delete attached file for the selected document
		ondelAttachment: function(oEvent) {
			var i = oEvent.getParameter("listItem");
			var encodedTitle = encodeURI(i.getTitle());

			var delModel = this.getOwnerComponent().getModel("attachModel");
			var path1 = "/ZSMSet";
			if (poFlag === 4) {
				delModel = this.getOwnerComponent().getModel("fiattachModel");
				path1 = "/ZDOWNATTCHSet";
			}

			var path = path1 + "(FNAME='" + encodedTitle + "',INV_NO='" + this.createdDoc +
				"',FTYPE='',CHANGEIND='',OLDFILE='',FILEID='')";
			delModel.setHeaders({
				"X-REQUESTED-WITH": "X"
			});

			delModel.remove(path, {
				success: function(oData) {
					sap.m.MessageToast.show("File Deleted");
					this.getAttachment2();
				}.bind(this),
				error: function(oError) {
					sap.m.MessageToast.show("Error deleting file");
				}
			});
		},

		// event handler for adding attachemnts in upload collection. Setting file headers for selected file 
		onChange: function(oEvent) {
			var oUploadCollection = oEvent.getSource();
			this.csrfToken = this.getModel().getSecurityToken();

			var sFileId = oEvent.getParameter("mParameters").id;
			// this.getView().byId(sFileId).setSendXHR(true);
			sap.ui.getCore().byId(sFileId).setSendXHR(true);

			var file = oEvent.getParameter("files")[0];
			oUploadCollection.addHeaderParameter(new UploadCollectionParameter({
				name: "x-csrf-token",
				value: this.csrfToken
			}));
			oUploadCollection.addHeaderParameter(new UploadCollectionParameter({
				name: "FNAME",
				value: file.name
			}));
			var extension = file.name.split('.').pop();
			oUploadCollection.addHeaderParameter(new UploadCollectionParameter({
				name: "FTYPE",
				value: extension
			}));
			oUploadCollection.addHeaderParameter(new UploadCollectionParameter({
				name: "X-REQUESTED-WITH",
				value: "X"
			}));
		},

		// function for setting header paramater for documnet number before actual upload starts
		onBeforeUploadStarts: function(oEvent) {
			var oUploadCollection;
			if (poFlag === 0) {
				oUploadCollection = this.byId("attachDialog");
			} else if (poFlag === 1) {
				oUploadCollection = this.byId("attachDialogwpo");
			} else if (poFlag === 3) {
				oUploadCollection = sap.ui.getCore().byId("attachDialogchg");
			}
			oEvent.getParameters().addHeaderParameter(new UploadCollectionParameter({
				name: "INV_NO",
				value: this.createdDoc
			}));
			MessageToast.show("Upload Starting ");
			setTimeout(function() {
				console.log(this.createdDoc);
			}, 4000);
		},

		// event handler for uploading files - odata post call
		onStartUpload: function(oEvent) {
			var oUploadCollection;
			if (poFlag === 0) {
				oUploadCollection = this.byId("attachDialog");
			} else if (poFlag === 1) {
				oUploadCollection = this.byId("attachDialogwpo");
			} else if (poFlag === 3) {
				oUploadCollection = sap.ui.getCore().byId("attachDialogchg");
			} else if (poFlag === 4) {
				oUploadCollection = this.byId("attachDialogreq");
			} else if (poFlag === 5) {
				oUploadCollection = this.byId("attachDialogcn");
			}

			var cFiles = oUploadCollection.getItems().length;
			if (cFiles === 0) {

				MessageToast.show("select a file to upload");
			} else if (cFiles === 1) {

				oUploadCollection.upload();
			} else {
				MessageToast.show("Multiple Selection not possible currently. Kindly select only one file");
			}
		},

		// event handler for handling upload complete event of upload collection
		onUploadComplete: function(oevent) {
			MessageToast.show("Upload Completed !");
			this.getAttachment2();
		},

		// function to open selected file
		openFile: function(oEvent) {
			var src;
			var attModel;
			var filedata;
			src = oEvent.getSource();

			if (poFlag === 0) {
				attModel = this.byId("Attach_list").getModel();
				this.filename = src.getTitle();
				this.filetype = src.getInfo();
				this.fileid = src.data("fileid");
			} else if (poFlag === 1) {
				attModel = this.byId("Attach_list_wpo").getModel();
				this.filename = src.getTitle();
				this.filetype = src.getInfo();
				this.fileid = src.data("fileid");
			} else if (poFlag === 1) {
				attModel = this.byId("Attach_list_cn").getModel();
				this.filename = src.getTitle();
				this.filetype = src.getInfo();
				this.fileid = src.data("fileid");
			} else if (poFlag === 3) {
				attModel = sap.ui.getCore().byId("Attach_list_chg").getModel();
				this.filename = src.getTitle();
				this.filetype = src.getInfo();
				this.fileid = src.data("fileid");
			} else if (poFlag === 4 || dpedit === 1) {
				attModel = this.byId("Attach_listreq").getModel();
				this.filename = src.getTitle();
				this.filetype = src.getInfo();
				this.fileid = src.data("fileid");
			}
			this.checkFileType();
		},

		// function to che file types for download or open
		checkFileType: function() {
			if (this.filetype.toUpperCase() === "PDF" || this.filetype.toUpperCase().includes("TXT") || this.filetype.toUpperCase().includes(
					"TEXT") ||
				this.filetype.toUpperCase().includes("JPEG") || this.filetype.toUpperCase().includes("JPG") ||
				this.filetype.toUpperCase().includes("PNG")) {
				this.onOpen();
			} else {
				this.ondownload();
			}
		},

		// function called for downloadable files - excel, email, word
		ondownload: function() {
			var encodedTitle = encodeURI(this.filename);
			var path = "/sap/opu/odata/sap/ZATTACHMENT_SRV/ZSMSet(FNAME='" + encodedTitle + "',INV_NO='',FTYPE='" + this.filetype +
				"',FILEID='" + this.fileid +
				"',CHANGEIND='',OLDFILE='')/$value";
			if (poFlag === 4) {
				path = "/sap/opu/odata/sap/ZFI_DOWN_PAYMENT_SRV/ZDOWNATTCHSet(FNAME='" + encodedTitle + "',INV_NO='',FTYPE='" + this.filetype +
					"',FILEID='" + this.fileid +
					"',CHANGEIND='',OLDFILE='')/$value";
			}
			var printWin = window.open("", "", "height=900px width=1000px");
			printWin.document.body.innerHTML = "<iframe src=" + path + " height=900px width=1000px>";
			setTimeout(function() {
				setTimeout(printWin.close(), 2000);
			}, 2000);
		},

		// function called for openable files - jpg, png, txt, pdf
		onOpen: function() {
			var encodedTitle = encodeURI(this.filename);
			var path = "/sap/opu/odata/sap/ZATTACHMENT_SRV/ZSMSet(FNAME='" + encodedTitle + "',INV_NO='',FTYPE='" + this.filetype +
				"',FILEID='" + this.fileid +
				"',CHANGEIND='',OLDFILE='')/$value";
			if (poFlag === 4) {
				path = "/sap/opu/odata/sap/ZFI_DOWN_PAYMENT_SRV/ZDOWNATTCHSet(FNAME='" + encodedTitle + "',INV_NO='',FTYPE='" + this.filetype +
					"',FILEID='" + this.fileid +
					"',CHANGEIND='',OLDFILE='')/$value";
			}
			var printWin = window.open("", "", "height=900px width=1000px");
			printWin.document.body.innerHTML = "<iframe src=" + path + " height=900px width=1000px>";
		},

		////////////////////////////// COMMON VALIDATION FUNCTIONS ///////////////////////////////////

		// validation function for allowing only alphabets, digits and few special characters in input box
		// chInv: function(oe) {
		// 	var regex = /^[A-Za-z0-9 /-]+$/;
		// 	// var regex = /^[A-Za-z0-9 \/-]+$/;
		// 	var input = oe.getSource().getValue();
		// 	if (!input.match(regex)) {
		// 		MessageToast.show("Enter only alphanumeric values '/', '-' and space are allowed");
		// 		if (poFlag !== 3) {
		// 			oe.getSource().setValue();
		// 		} else {

		// 			if (oe.getSource().getId().includes("txtgstinvoicechng")) {
		// 				sap.ui.getCore().byId("txtgstinvoicechng").setValue(this.gstinv);
		// 			} else {
		// 				sap.ui.getCore().byId("txtcomminvoicechng").setValue(this.comminv);
		// 			}
		// 		}
		// 	}
		// },////jd code 
		chInv: function(oe) {
    
    if (clearingInProgress) {
        return;
    }
    
    var input = oe.getSource().getValue();
    
   
    if (input.trim() === "") {
        return;
    }
    
    var regex = /^[A-Za-z0-9 /-]+$/;
    
    if (!input.match(regex)) {
        MessageToast.show("Enter only alphanumeric values '/', '-' and space are allowed");
        
        if (poFlag !== 3) {
            oe.getSource().setValue("");
        } else {
            if (oe.getSource().getId().includes("txtgstinvoicechng")) {
                sap.ui.getCore().byId("txtgstinvoicechng").setValue(this.gstinv || "");
            } else {
                sap.ui.getCore().byId("txtcomminvoicechng").setValue(this.comminv || "");
            }
        }
    }
},
		


		// function to check length of value entered in input box
		lengthCheck: function(oe) {
			var temp;
			if (oe.getSource().getValue().length < 11) {
				temp = oe.getSource().getValue();
			} else if (oe.getSource().getValue().length === 11) {
				oe.getSource().setValue(temp);
			}
		},

		// function to restict user input in value help controls
		f4Edit: function(oevent) {

			if (oevent.getParameter("value") !== "") {
				MessageToast.show("Select value from F4 help");
				if (poFlag !== 3) {
					// setting controls to empty value
					oevent.getSource().setValue();
				} else {
					// setting controls to bound value in change screen
					console.log(sap.ui.getCore().byId("txtsuppnamechng").getValue());
					sap.ui.getCore().byId("txtcompcodechng").bindValue("resultModel1>/Header/Bukrs");
					sap.ui.getCore().byId("txtDeptchng").bindValue("resultModel1>/Header/Department");
					sap.ui.getCore().byId("txtTermPaymentchng").bindValue("resultModel1>/Header/ZTERM");
					sap.ui.getCore().byId("txtPlantchg").bindValue("resultModel1>/WERKS");
					sap.ui.getCore().byId("obusinessplacechng").bindValue("resultModel1>/Header/BUPLA");
					sap.ui.getCore().byId("oseccodechng").bindValue("resultModel1>/Header/SECCODE");
					sap.ui.getCore().byId("txtsuppnamechng").bindValue("resultModel1>/Header/Name1");
				}
			}
		},

		// function to validate date entry in date controls
		validateDate: function(oe) {
			var bValid = oe.getParameter("valid");
			if (!bValid) {
				oe.getSource().setValue("");
				sap.m.MessageBox.show("Please enter a valid date");
				return;
			}
		},

		/////////////   *******************    CREATE/ CHANGE DOWN PAYMENT REQUEST  FUNCTIONS   *********************///////////////

		// function to open createreq fragment for invoice with po and setting its model
		opencreatereq: function(oEvent) {
			this.createdDoc = "";
			this.el = "";
			this._calculatedTotal = 0;
			var oView = this.getView();
			createreqModel = new JSONModel();
			if (!this.reqDialog) {
				this.reqDialog = sap.ui.xmlfragment(oView.getId(), "invoice.ZInvoiceApp.view.createreq", this);
			}
			this.reqDialog.setModel(createreqModel);

			this.reqDialog.open();
			this.showScreen();
		},

		// function for displaying the screen for with po or without po 
		showScreen: function(oEvent) {
			this.clearAllDatareq();
			this.byId("reqTiltle").setText("Create Down Payment Request");
			this.byId("sfRequestedit").setVisible(false);
			this.byId("sfRequest").setVisible(true);
			this.byId("selDP").setVisible(true);
			this.byId("btnClear").setVisible(true);
			this.byId("createbtnreq").setText("Create");
			var dp;
			if (oEvent) {
				dp = oEvent.getParameter("selectedItem").getText();
			} else {
				dp = this.byId("selDP").getSelectedItem().getText();
			}
			MessageToast.show(dp);
			if (dp.includes("out")) {
				// without po
				this.byId("inpPO").setVisible(false);
				// this.byId("inpAmount").setVisible(false);
				this.byId("inpPoAmount").setVisible(false);
				this.byId("inpPercent").setVisible(false);

				this.byId("downpaymentreqPO").setVisible(false);
				this.byId("downpaymentreq").setVisible(true);
				this.byId("tbDpWpo").setVisible(true);
				this.byId("inpVendorCode").setEditable(true);
				this.byId("inpCompCode").setEditable(true);

			} else {
				// with po
				this.byId("inpPO").setVisible(true);
				// this.byId("inpAmount").setVisible(false);
				this.byId("inpPoAmount").setVisible(true);
				this.byId("inpPercent").setVisible(true);

				this.byId("downpaymentreqPO").setVisible(true);
				this.byId("downpaymentreq").setVisible(false);
				this.byId("tbDpWpo").setVisible(false);
				this.byId("inpVendorCode").setEditable(false);
				this.byId("inpCompCode").setEditable(false);
			}

		},

		// enent handler for po input submit press in create down paymnet screen	
		onInputChangedp: function(oEvent) {
			odataModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZFI_DOWN_PAYMENT_SRV/");
			var sPOInput = oEvent.getSource().getValue().trim(); // Get and trim user input

			if (sPOInput === "") {
				MessageToast.show("Please enter a PO number.");
				return;
			}
			this._fetchHeaderDatadp(sPOInput, function() {

				this._fetchLineItemsdp(sPOInput, function() {

				}.bind(this));
			}.bind(this));
		},

		//  fetching header data based on po number for dp
		_fetchHeaderDatadp: function(sPOInput, callback) {
			var that = this;
			this.po = sPOInput;
			console.log(sPOInput);
			var headerFilter = [new Filter("Ebeln", FilterOperator.EQ, sPOInput)];
			// Read header data
			this.getOwnerComponent().getModel("dpModel").read("/DOWNPAYHEADERSet", {
				filters: headerFilter,
				success: function(oData) {
					if (oData.results.length === 0) {
						MessageToast.show("PO number not found.");
						var oModel = new sap.ui.model.json.JSONModel();
						if (this.dpDialog) {
							this.dpDialog.setModel(oModel, "xresultModel");
						} else {
							this.reqDialog.setModel(oModel, "resultModel");
						}
						return;
					}
					var oHeaderData = oData.results[0]; // Assuming the header data is the first result
					// Initialize the model if it's not defined
					var oModel = that.getView().getModel("xresultModel");
					if (!oModel) {
						oModel = new sap.ui.model.json.JSONModel();
					}
					that.getView().setModel(oModel, "xresultModel");
					// Set the header data to the model
					oModel.setProperty("/Header", oHeaderData);
					oModel.setProperty("/BUKRS", oData.results[0].Bukrs);
					oModel.setProperty("/Vendor", oData.results[0].Lifnr);
					if (this.dpDialog) {
						that.dpDialog.setModel(oModel, "xresultModel");
					} else {
						that.reqDialog.setModel(oModel, "resultModel");
						this.ccfilter = oData.results[0].Bukrs;
						this.venfilter = oData.results[0].Lifnr;
						this.venname = oData.results[0].Name1;
					}

					if (typeof callback === "function") {
						callback();
					}
					BusyIndicator.hide();
				}.bind(this),
				error: function(error) {
					BusyIndicator.hide();
					var errMsg = "";
					try {
						errMsg = JSON.parse(error.responseText).error.message.value;
					} catch (e) {
						errMsg = error.responseText;
					}
					MessageToast.show("Please Check PO Number");
				}.bind(this)
			});
		},

		//  fetching item data based on po number for dp
		_fetchLineItemsdp: function(sPOInput, callback) {
			var that = this;
			// Define the filter based on the entered PO number
			var aFilter = [new Filter("Ebeln", FilterOperator.EQ, sPOInput)];
			// Read the line items
			this.getOwnerComponent().getModel("dpModel").read("/DOWNPAYITEMSet", {
				filters: aFilter,
				success: function(oData) {
					if (oData.results.length === 0) {
						MessageToast.show("No line items found for the entered PO number.");
						return;
					}

					var aItems = oData.results; // Array of line items
					// Initialize the model if it's not defined
					var oModel = that.getView().getModel("xresultModel");
					if (!oModel) {
						oModel = new sap.ui.model.json.JSONModel();
						that.getView().setModel(oModel, "xresultModel");
					}
					// Set the line items in the model
					var totValue = 0;
					oModel.setProperty("/Items", aItems);
					oModel.setProperty("/Items/0/TaxCode", "");
					if (this.dpDialog) {
						that.dpDialog.setModel(oModel, "xresultModel");
						var a = this.byId("downpayment").getItems();

						a.forEach(function(oItem) {
							oItem.setSelected(true); // Select the item
							var amt = parseFloat(oItem.getCells()[6].getText()) + parseFloat(oItem.getCells()[7].getText());
							totValue = totValue + amt;
						});
						this.byId("zTotaldownpayment").setValue(totValue);
					} else {
						that.reqDialog.setModel(oModel, "resultModel");
						var b = this.byId("downpaymentreqPO").getItems();

						b.forEach(function(oItem) {
							var amt2 = parseFloat(oItem.getCells()[5].getValue());
							totValue = totValue + amt2;
						});
						this.byId("inpAmount").setValue(totValue);
					}

					var afilter = [new Filter("TotalDownPay", FilterOperator.EQ, totValue),
						new Filter("Ebeln", FilterOperator.EQ, this.po)
					];
					odataModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZFI_DOWN_PAYMENT_SRV/");
					this.fillApprover1(afilter, function() {

					}.bind(this));

					if (typeof callback === "function") {
						callback();
					}
					BusyIndicator.hide();
				}.bind(this),
				error: function(error) {
					BusyIndicator.hide();
					var errMsg = "";
					try {
						errMsg = JSON.parse(error.responseText).error.message.value;
					} catch (e) {
						errMsg = error.responseText;
					}
					MessageToast.show("Error fetching line items: " + errMsg);
				}
			});
		},

		// event handler for selection of dp request line items	
		onSelectItemdpr: function(oEvent) {
			var tbl = oEvent.getSource();
			this.totAmt = 0;
			var lif = this.byId("inpVendorCode").getValue();
			var po = this.byId("inpPO").getValue();
			if (dpedit === 1) {
				lif = this.byId("inpVendorCodech").getValue();
				po = this.byId("inpPOch").getValue();
			}
			console.log("PO:" + po);
			if (tbl.getSelectedItems().length > 0) {

				var aSel = tbl.getSelectedItems();
				aSel.forEach(function(oItem) {
					var oCells = oItem.getCells();
					var itemAmt = 0;
					if (oCells[5].getValue()) {
						itemAmt = parseInt(oCells[5].getValue());
					}

					this.totAmt = this.totAmt + itemAmt;
					this._calculatedTotal = this.totAmt;
				}.bind(this));
				var afilter = [new Filter("TotalDownPay", FilterOperator.EQ, this.totAmt),
					new Filter("Werks", FilterOperator.EQ, this.plant)
				];
				if (po === "") {
					afilter.push(new Filter("Lifnr", FilterOperator.EQ, lif));
				} else {
					afilter.push(new Filter("Ebeln", FilterOperator.EQ, po));
				}
				if (this.el === "X") {
					afilter.push(new Filter("EL", FilterOperator.EQ, this.el));
				}
				odataModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZFI_DOWN_PAYMENT_SRV/");
				// calling fillApprover function to fetch approvers
				this.fillApprover1(afilter, function() {}.bind(this));
			}
			this.byId("inpAmount").setValue(this.totAmt);
			this.byId("inpAmountch").setValue(this.totAmt);
		},

		// Value help request for displaying Payment Method dialog on down payment request screen
		onValueHelpRequestPayMeth: function(oEvent) {
			var oView = this.getView();
			var oInput = oEvent.getSource();

			// Create the dialog if it doesn't exist for Business Place
			if (!this._oPayMethodDialog) {
				this._oPayMethodDialog = new sap.m.Dialog({
					title: "Select Payment Method",
					contentWidth: "50%",
					content: [
						new sap.m.SearchField({
							placeholder: "Search Payment Method",
							liveChange: this.onSearchPayMeth.bind(this)
						}),
						new sap.m.Table({
							id: "payMethTable",
							inset: true,
							columns: [
								new sap.m.Column({
									header: new sap.m.Text({
										text: "Payment Method"
									})
								})
							]
						})
					],
					buttons: [
						new sap.m.Button({
							text: "Close",
							press: function() {
								this._oPayMethodDialog.close();
							}.bind(this)
						})
					]
				});

				// Add the dialog as a dependent to the view
				oView.addDependent(this._oPayMethodDialog);
			}
			this._oPayMethodDialog.getContent()[0].setValue();
			// Fetch data from OData service and bind it to the table for Business Place
			var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZFI_DOWN_PAYMENT_SRV/");
			var oTable = this._oPayMethodDialog.getContent()[1]; // Get the table from the dialog
			var afilters = [new Filter("Bukrs", FilterOperator.EQ, this.ccfilter),
				new Filter("Lifnr", FilterOperator.EQ, this.venfilter)
			];
			oModel.read("/PaymentMethodSet", {
				filters: afilters,
				success: function(oData) {
					if (oData && oData.results && oData.results.length > 0) {
						var otableModel = new sap.ui.model.json.JSONModel();
						otableModel.setData({
							paymentMethods: oData.results
						});

						oTable.setModel(otableModel);
						oTable.bindItems({
							path: "/paymentMethods",
							template: new sap.m.ColumnListItem({
								type: "Active", // Make the row clickable
								cells: [
									new sap.m.Text({
										text: "{Zwels}"
									})
								]
							})
						});

						oTable.attachItemPress(function(oEvent) {
							var oSelectedItem = oEvent.getParameter("listItem");
							var oContext = oSelectedItem.getBindingContext();
							var sSelectedPm = oContext.getProperty("Zwels");
							oInput.setValue(sSelectedPm);
							this._oPayMethodDialog.close();

						}.bind(this));
						this._oPayMethodDialog.open();
					} else {
						sap.m.MessageToast.show("No data available.");
					}
				}.bind(this),
				error: function(oError) {
					sap.m.MessageToast.show("Error fetching Payment Methods from OData service.");
				}
			});
		},

		// function is called to search payment method in payment method dialog
		onSearchPayMeth: function(oEvent) {
			var payMethDlg = oEvent.getSource().getParent();
			var query = oEvent.getParameter("newValue"); // Get the search query
			var binding2 = payMethDlg.getContent()[1].getBinding("items"); // Get the table binding
			// Prepare filters
			var deptFilter = [];
			var filters = [];
			if (query) {
				deptFilter = [new Filter("Zwels", FilterOperator.Contains, query)];
				filters = new sap.ui.model.Filter(deptFilter, false);
			}
			// Apply filters to the binding
			binding2.filter(filters, "Application");
		},

		// Value help request for withholding tax code dialog on down payment request screen
		onValueHelpRequestWht: function(oEvent) {
			var oView = this.getView();
			var oInput = oEvent.getSource();

			// Create the dialog if it doesn't exist for Business Place
			if (!this._owhtDialog) {
				this._owhtDialog = new sap.m.Dialog({
					title: "Select WHT Code",
					contentWidth: "50%",
					content: [
						new sap.m.SearchField({
							placeholder: "Search WHT Code",
							liveChange: this.onSearchwht.bind(this)
						}),
						new sap.m.Table({
							id: "whtTable",
							inset: true,
							columns: [
								new sap.m.Column({
									header: new sap.m.Text({
										text: "WHT Code"
									})
								})
							]
						})
					],
					buttons: [
						new sap.m.Button({
							text: "Close",
							press: function() {
								this._owhtDialog.close();
							}.bind(this)
						})
					]
				});

				// Add the dialog as a dependent to the view
				oView.addDependent(this._owhtDialog);
			}
			this._owhtDialog.getContent()[0].setValue();
			// Fetch data from OData service and bind it to the table for Business Place
			var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZFI_DOWN_PAYMENT_SRV/");
			var oTable = this._owhtDialog.getContent()[1]; // Get the table from the dialog
			var afilters = [new Filter("Bukrs", FilterOperator.EQ, this.ccfilter),
				new Filter("Lifnr", FilterOperator.EQ, this.venfilter)
			];
			oModel.read("/WITHTSet", {
				filters: afilters,
				success: function(oData) {
					if (oData && oData.results && oData.results.length > 0) {
						var otableModel = new sap.ui.model.json.JSONModel();
						otableModel.setData({
							whtMethods: oData.results
						});

						oTable.setModel(otableModel);
						oTable.bindItems({
							path: "/whtMethods",
							template: new sap.m.ColumnListItem({
								type: "Active", // Make the row clickable
								cells: [
									new sap.m.Text({
										text: "{Witht}"
									})
								]
							})
						});

						// Add selection event handler
						oTable.attachItemPress(function(oEvent) {
							var oSelectedItem = oEvent.getParameter("listItem");
							var oContext = oSelectedItem.getBindingContext();
							var sSelectedwt = oContext.getProperty("Witht");
							oInput.setValue(sSelectedwt);
							this._owhtDialog.close();

						}.bind(this));
						this._owhtDialog.open();
					} else {
						sap.m.MessageToast.show("No data available.");
					}
				}.bind(this),
				error: function(oError) {
					sap.m.MessageToast.show("Error fetching Payment Methods from OData service.");
				}
			});
		},

		// function to search for a with holding tax code in whtc dialog screen
		onSearchwht: function(oEvent) {
			var wtDlg = oEvent.getSource().getParent();
			var query = oEvent.getParameter("newValue"); // Get the search query
			var binding2 = wtDlg.getContent()[1].getBinding("items"); // Get the table binding
			// Prepare filters
			var deptFilter = [];
			var filters = [];
			if (query) {
				deptFilter = [new Filter("Witht", FilterOperator.Contains, query)];
				filters = new sap.ui.model.Filter(deptFilter, false);
			}
			// Apply filters to the binding
			binding2.filter(filters, "Application");
		},

		// function called to validate data for dp request screen before posting
		onValidatedpreq: function() {
			var frag = this.reqDialog;
			var isValid = true; // Initialize a flag for overall validation

			if (frag) {
				// approver mandatory validations
				
				// if (this.byId("zcomboApprover3req").getItems().length > 0 && !this.byId("zcomboApprover3req").getSelectedKey()) {
				// 	MessageToast.show("Please select Approvers ");
				// 	isValid = false;
				// }

				if (this.byId("zcomboApprover3req").getItems().length === 0) {} else {

					if (!this.byId("zcomboApprover3req").getSelectedKey()) {
						MessageToast.show("Please select Approvers ");
						isValid = false;
					}
				}

				if (!this.byId("zcomboApprover1req").getSelectedKey() || !this.byId("zcomboApprover2req").getSelectedKey()) {
					MessageToast.show("Please select Approvers");
					isValid = false;
				}

				if (this.byId("createbtnreq").getText().includes("Create")) { // mandatory validation for create screen
					if (!this.byId("dpDocDate").getValue() || !this.byId("inpCompCode").getValue() || !this.byId("dpPostDate").getValue() ||
						!this.byId("inpPlant").getValue() || !this.byId("inpVendorCode").getValue() || !this.byId("inpRefNo").getValue() ||
						!this.byId("inpBusiPl").getValue() || !this.byId("inpSecCode").getValue() || !this.byId("inpbankAc").getValue() ) {
						MessageToast.show("Please enter all mandatory field values ");
						isValid = false;
						return isValid;
					}
				} else { // mandatory validation for update screen
					if (!this.byId("dpDocDatech").getValue() || !this.byId("inpCompCodech").getValue() || !this.byId("dpPostDatech").getValue() ||
						!this.byId("inpPlantch").getValue() || !this.byId("inpVendorCodech").getValue() || !this.byId("inpRefNoch").getValue() ||
						!this.byId("inpBusiPlch").getValue() || !this.byId("inpSecCodech").getValue()) {
						MessageToast.show("Please enter all mandatory field values ");
						isValid = false;
						return isValid;
					}
				}
				var itemLen = 0;
				var aItems;
				if (this.po) {
					aItems = this.byId("downpaymentreqPO").getSelectedItems();
				} else {
					aItems = this.byId("downpaymentreq").getSelectedItems();
				}
				console.log(aItems.length);
				itemLen = aItems.length;
				if (itemLen === 0) {
					MessageToast.show("Please select row to post ");
					isValid = false;
				} else {
					aItems.forEach(function(oItem) {
						var oCells = oItem.getCells();
						// validation for ensuring wht code and wht amount fields are both filled or both are empty
						if (oCells[3].getValue() && (parseInt(oCells[4].getValue()) === 0) || !oCells[4].getValue()) {
							MessageToast.show("Enter value for WHT Amount");
							isValid = false;
						} else if (parseInt(oCells[4].getValue()) > 0 && !oCells[3].getValue()) {
							MessageToast.show("Enter value for WHT Code");
							isValid = false;
						}
					});
				}
				return isValid;
			}
		},

		// function called for posting down payment details from create and change screens
		onPostDPreq: function(oEvent) {
			var validFlag = this.onValidatedpreq();
			if (!validFlag) {
				return;
			}
			var postddate, docddate;
			var app1 = "",
				app2 = "",
				app3 = "",
				req = "",
				req_item = "",
				ebeln = "",
				el = this.el;
			var docdate, cc, plant, postdate, name1, bp, sec, totalamt, htext, assign, ref, dpper = "0",
				poamt = "0",
				ACC_NO, ACC_NAME, IFSC_CODE;

			var dueon, paymethod, whtcode, whtamt, amt, assign2, text, taxcode;
			app1 = this.byId("zcomboApprover1req").getSelectedKey();
			app2 = this.byId("zcomboApprover2req").getSelectedKey();
			if (this.byId("zcomboApprover3req").getSelectedKey()) {
				app3 = this.byId("zcomboApprover3req").getSelectedKey();
			}
			var row = this.byId("downpaymentreq").getItems()[0];

			// fetching data from create screen
			if (this.byId("createbtnreq").getText().includes("Create")) {
				if (this.po) {
					MessageToast.show("PO: " + this.byId("inpPO").getValue());
					ebeln = this.byId("inpPO").getValue();
					poamt = this.byId("inpPoAmount").getValue();
					dpper = this.byId("inpPercent").getValue();
				} else {
					MessageToast.show("NO PO");
				}
				name1 = this.venname;
				cc = this.byId("inpCompCode").getValue();
				plant = this.byId("inpPlant").getValue();
				ref = this.byId("inpRefNo").getValue();
				bp = this.byId("inpBusiPl").getValue();
				sec = this.byId("inpSecCode").getValue();
				htext = this.byId("inpText").getValue();
				assign = this.byId("inpAssign").getValue();
				totalamt = this.byId("inpAmount").getValue();
				ACC_NO = this.byId("inpbankAc").getValue();
				ACC_NAME = this.byId("inpAcHoder").getValue();
				IFSC_CODE = this.byId("inpIfsc").getValue();
				docdate = this.byId("dpDocDate").getValue();
				postdate = this.byId("dpPostDate").getValue();

				docddate = this.byId("dpDocDate").getDateValue();
				postddate = this.byId("dpPostDate").getDateValue();
				if ((docddate.getTime() > new Date().getTime()) || (postddate.getTime() > new Date().getTime())) {
					MessageBox.show("Posting / Document Date should be less than System Date");
					return;
				}
				if (docddate.getTime() > postddate.getTime()) {
					MessageBox.show("Document Date should not be greater than Posting Date");
					return;
				}

			} else { // fetching data from change screen
				if (this.po) {
					MessageToast.show("PO: " + this.byId("inpPO").getValue());
					ebeln = this.byId("inpPOch").getValue();
					name1 = this.venname;
					poamt = this.byId("inpPoAmountch").getValue();
					dpper = this.byId("inpPercentch").getValue();
				} else {
					MessageToast.show("NO PO");
					name1 = this.byId("inpVendorNamech").getValue();
				}
				cc = this.byId("inpCompCodech").getValue();
				plant = this.byId("inpPlantch").getValue();
				ref = this.byId("inpRefNoch").getValue();

				bp = this.byId("inpBusiPlch").getValue();
				sec = this.byId("inpSecCodech").getValue();
				htext = this.byId("inpTextch").getValue();
				assign = this.byId("inpAssignch").getValue();
				totalamt = this.byId("inpAmountch").getValue();
				docdate = this.byId("dpDocDatech").getValue();
				postdate = this.byId("dpPostDatech").getValue();
				ACC_NO = this.byId("inpbankAcch").getValue();
				ACC_NAME = this.byId("inpAcHoderch").getValue();
				IFSC_CODE = this.byId("inpIfscch").getValue();
				req = this.byId("inpReqIdch").getValue();
				req_item = "1";
			}

			// creating payload for posting dp request
			var oHeader = {
				"Req_Id": req,
				"Ebeln": ebeln,
				"EL": el,
				"Bldat": docdate,
				"Bukrs": cc,
				"Budat": postdate,
				"Reference": ref,
				"Lifnr": this.venfilter,
				"Name1": name1,
				"TotalDownPay": totalamt,
				"TotalPoAmt": poamt,
				"Dppct": dpper,
				"App1": app1,
				"App2": app2,
				"App3": app3,
				"Bupla": bp,
				"Seccode": sec,
				"Werks": plant,
				"Text": htext,
				"Assignment": assign,
				"IFSC_CODE": IFSC_CODE,
				"ACC_NO": ACC_NO,
				"ACC_NAME": ACC_NAME,
				"ITEM": []
			};
			if (this.po) {
				row = this.byId("downpaymentreqPO").getItems();
			} else {
				row = this.byId("downpaymentreq").getItems();

			}
			// fetching item details for each row
			row.forEach(function(item) {
				var ocontext = item.getBindingContext("resultModel");
				dueon = ocontext.getProperty("Due_on");

				paymethod = ocontext.getProperty("Zwels");
				whtcode = ocontext.getProperty("Witht");
				whtamt = ocontext.getProperty("Wt_Bs1") || "0.00";
				if (this.po) {
					amt = ocontext.getProperty("Dpamt");
				} else {
					amt = ocontext.getProperty("Amount");
				}

				assign2 = ocontext.getProperty("Assignment");
				text = ocontext.getProperty("Text");

				oHeader.ITEM.push({
					"Ebeln": ebeln,
					"Req_Id": req,
					"Req_Id_Item": req_item,
					"Due_on": dueon,
					"Witht": whtcode,
					"Wt_Bs1": whtamt,
					"Zwels": paymethod,
					"Amount": amt,
					"Dpamt": amt,
					"Text": text,
					"Assignment": assign2
				});
			}.bind(this));
			var oModel = this.getOwnerComponent().getModel("dpModel");
			BusyIndicator.show(0);

			// post call for down payment request
			oModel.create("/DOWNPAYHEADERSet", oHeader, {
				success: function(oResponse) {
					BusyIndicator.hide();

					this.byId("uploadbtnreq").setEnabled(true);
					if (this.byId("createbtnreq").getText().includes("Create")) {
						req = oResponse.Req_Id;
						MessageBox.show("Data posted successfully! Document No : " + req);
					} else {
						MessageBox.show("Data updated successfully!");
					}
					this.byId("createbtnreq").setEnabled(false);
					this.createdDoc = req;
				}.bind(this),
				error: function(oError) {
					BusyIndicator.hide();
					var errMsg = "";
					try {
						errMsg = JSON.parse(oError.responseText).error.message.value;
					} catch (e) {
						errMsg = oError.responseText;
					}
					MessageBox.error("Error posting downpaymnet data: " + errMsg);
				}.bind(this)
			});

		},
		// function to close  fragment for down payment  request
		closepressreq: function() {
			this.reqDialog.close();
			this.clearAllDatareq();
			this.onGoPress();
		},

		// function to clear the screen for down payment request
		clearAllDatareq: function() {
			dpedit = 0;
			this.createdDoc = "";
			this._calculatedTotal = 0;
			this.el = "";
			// Clear individual input fields by setting them to empty strings
			this.byId("inpPO").setValue("");
			this.byId("dpDocDate").setValue("");
			this.byId("inpCompCode").setValue("");
			this.byId("dpPostDate").setValue("");
			this.byId("inpPlant").setValue("");
			this.byId("inpRefNo").setValue("");
			this.byId("inpVendorCode").setValue("");
			this.byId("inpBusiPl").setValue("");
			this.byId("inpSecCode").setValue("");
			this.byId("inpAmount").setValue("");
			this.byId("inpText").setValue("");
			this.byId("inpAssign").setValue("");

			this.byId("inpbankAc").setValue("");
			this.byId("inpAcHoder").setValue("");
			this.byId("inpIfsc").setValue("");
			this.byId("inpbankAcch").setValue("");
			this.byId("inpAcHoderch").setValue("");
			this.byId("inpIfscch").setValue("");

			this.byId("checkEL1").setSelected(false);
			this.byId("uploadbtnreq").setEnabled(false);
			this.byId("createbtnreq").setEnabled(true);
			this.byId("checkEL1").setEditable(false);
			aModel = new JSONModel();
			this.byId("zcomboApprover1req").setModel(aModel);
			this.byId("zcomboApprover2req").setModel(aModel);
			this.byId("zcomboApprover3req").setModel(aModel);
			this.byId("attachDialogreq").destroyItems();
			this.byId("Attach_listreq").setModel(new JSONModel());

			var oModel = new sap.ui.model.json.JSONModel();

			// Empty model created for line item table of down payment without po 
			if (this.byId("selDP").getSelectedItem().getText().includes("out")) {
				var itemData = {
					"Items": [{
						TaxCode: "",
						Due_on: "",
						Zwels: "",
						Witht: "",
						Wt_Bs1: 0,
						Amount: 0,
						Assignment: "",
						Text: ""
					}]
				};
				oModel.setData(itemData);
			}
			this.reqDialog.setModel(oModel, "resultModel");
		},

		// removal of spaces from header hext input box
		checkHeader: function(oevent) {
			var headerTest = oevent.getParameter("value");
			if (headerTest.includes(" ")) {
				MessageToast.show("Header text cannot contain space");
				oevent.getSource().setValue("");
				if (dpedit === 1) {
					oevent.getSource().setValue(this.text);
				}
			}
		},

		/////////////   *******************    CREATE CREDIT NOTE SCREEN  FUNCTIONS   *********************///////////////

		// function to open createcnote fragment for creditnote and setting its model
		opencreatecn: function() {
			this.createdDoc = "";
			this._calculatedTotal = parseInt(0);
			this.el = "";

			var oView = this.getView();
			createModel = new JSONModel();
			if (!this.cnDialog) {
				this.cnDialog = sap.ui.xmlfragment(oView.getId(), "invoice.ZInvoiceApp.view.createcnote", this);
			}
			this.cnDialog.setModel(createModel);

			this.cnDialog.open();
			oAttachModel = new JSONModel([]);
			setTimeout(function() {
				this.byId("Attach_list_cn").setModel(oAttachModel);
			}.bind(this), 1000);
		},

		// function to close  fragment for credit note screen
		closepresscnote: function() {
			this.cnDialog.close();
			this.clearAllDatacnote();
			this.onGoPress();
		},

		// function to clear the screen for credit note
		clearAllDatacnote: function() {
			this._calculatedTotal = 0;
			this.createdDoc = "";
			this.EL = "";

			this.byId("attachDialogcn").destroyItems();
			this.byId("Attach_list_cn").setModel(new JSONModel());

			// Clear individual input fields by setting them to empty strings
			this.byId("txtInvvaluecn").setValue("");

			this.byId("txtTaxcn").setValue("");
			this.byId("txtrefinvoicecn").setValue("");
			this.byId("txtveninv").setValue("");

			this.byId("txtcompanycn").setValue("");
			this.byId("txtPlantcn").setValue("");
			this.byId("txtFy").setValue("");

			this.byId("txtgstinvoicecn").setValue("");
			this.byId("oinvoicedatecn").setValue("");
			this.byId("txtcompcodecn").setValue("");
			this.byId("obusinessplacecn").setValue("");
			this.byId("oseccodecn").setValue("");
			this.byId("oRemarkscn").setValue("");

			this.byId("txtsuppnamecn").setValue("");
			this.byId("txtsuppname1cn").setValue("");
			this.byId("txtgstloccn").setValue("");
			this.byId("txtgstncn").setValue("");
			this.byId("btnAddcn").setEnabled(true);

			this.byId("tblItemscn").setVisible(true);
			this.byId("tblrefItemscn").setVisible(false);
			var newModel = new sap.ui.model.json.JSONModel();
			newModel.setData({
				"Header": {},
				"Items": []
			});
			this.cnDialog.setModel(newModel, "resultModel");

			this.byId("uploadbtncn").setEnabled(false);
			this.byId("createbtncn").setEnabled(true);

			this.byId("Attach_list_cn").setModel(new JSONModel());
			aModel = new JSONModel();
			this.byId("comboApprover1cn").setModel(aModel);
			this.byId("comboApprover2cn").setModel(aModel);
			this.byId("comboApprover3cn").setModel(aModel);
		},

		// function to fetch invoice details in credit note screen based on ref inv no/ vendor inv no/ fiscal year/ company code
		fetcDetails: function(oEvent) {
			this.byId("btnAddcn").setEnabled(false);

			var refInv = this.byId("txtrefinvoicecn").getValue().trim();
			var ccode = this.byId("txtcompanycn").getValue().trim();
			var fy = this.byId("txtFy").getValue().trim();
			var refVenInv = this.byId("txtveninv").getValue().trim();
			var vendor = this.byId("txtsuppname1cn").getValue().trim();
			this.byId("tblItemscn").setVisible(false);
			this.byId("tblrefItemscn").setVisible(true);
			var refFilter;

			// setting filters based on data entered by the user
			var val = refInv && ccode && fy && !refVenInv;
			if (refInv && ccode && fy && refVenInv === "") {
				refFilter = [new sap.ui.model.Filter("Invoice_no", sap.ui.model.FilterOperator.EQ, refInv),
					new sap.ui.model.Filter("Bukrs", sap.ui.model.FilterOperator.EQ, ccode),
					new sap.ui.model.Filter("Gjahr", sap.ui.model.FilterOperator.EQ, fy)
				];
			} else if (refVenInv && refInv === "" && ccode && fy && vendor) {
				refFilter = [new sap.ui.model.Filter("Xblnr", sap.ui.model.FilterOperator.EQ, refVenInv),
					new sap.ui.model.Filter("Bukrs", sap.ui.model.FilterOperator.EQ, ccode),
					new sap.ui.model.Filter("Gjahr", sap.ui.model.FilterOperator.EQ, fy),
					new sap.ui.model.Filter("Lifnr", sap.ui.model.FilterOperator.EQ, vendor)
				];
			} else {
				MessageToast.show("Please enter data mannually.");
				this.byId("tblItemscn").setVisible(true);
				this.byId("tblrefItemscn").setVisible(false);

				this.byId("btnAddcn").setEnabled(true);
				return;
			}
			var oODataModel = this.getView().getModel(); // Assuming default OData model is used
			var oResultModelcn = new sap.ui.model.json.JSONModel();
			var itemcount = 0;
			// fetching details form odata entity set
			oODataModel.read("/INVOICEITEMSet", {
				filters: refFilter,
				success: function(oDataItems) {
					if (oDataItems.results && oDataItems.results.length > 0) {
						oResultModelcn.setProperty("/Items", oDataItems.results);
						this.plant = oDataItems.results[0].Werks;
						itemcount = oDataItems.results.length;
					} else {
						sap.m.MessageToast.show("No line items found for Invoice: " + refInv);
					}
					// Fetch data from MMHEADERSet
					oODataModel.read("/INVOICEHEADERSet", {
						filters: refFilter,
						success: function(oDataHeader) {
							if (oDataHeader.results && oDataHeader.results.length > 0) {
								oResultModelcn.setProperty("/BUKRS", oDataHeader.results[0].Bukrs);
								oResultModelcn.setProperty("/Vendor", oDataHeader.results[0].Name1);
								oResultModelcn.setProperty("/BUPLACE", oDataHeader.results[0].BUPLA);
								oResultModelcn.setProperty("/SECTION_CODE", oDataHeader.results[0].SECCODE);
								oResultModelcn.setProperty("/FY", oDataHeader.results[0].Gjahr);
								oResultModelcn.setProperty("/Invoice_no", oDataHeader.results[0].Invoice_no);

								oResultModelcn.setProperty("/Header", oDataHeader.results[0]);
								this._calculatedTotal = oDataHeader.results[0].InvVal;
								this.ccfilter = oDataHeader.results[0].Bukrs;
								this.byId("tblItemscn").setVisible(false);
								this.byId("tblrefItemscn").setVisible(true);
							} else {
								sap.m.MessageToast.show("No header data found for Invoice: " + refInv);
							}

							this.getAttachment2();
						}.bind(this),
						error: function(oError) {
							sap.m.MessageToast.show("Error fetching header data for Invoice ");
						}
					});
				}.bind(this),
				error: function(oError) {
					sap.m.MessageToast.show("Error fetching line items for Invoice ");
				}

			});
			this.cnDialog.setModel(oResultModelcn, "resultModel");
		},

		// function to add line item row mannually in credit note screen
		_onAddcn: function(oEvent) {
			var item = new sap.m.ColumnListItem({
				cells: [
					new sap.m.Input({
						showValueHelp: true
					}).attachValueHelpRequest(this.onValueHelpRequestGlac, this).attachLiveChange(this.f4Edit, this),
					new sap.m.Input({
						showValueHelp: true
					}).attachValueHelpRequest(this.onValueHelpRequestCostCenter, this).attachLiveChange(this.f4Edit, this),
					new sap.m.Input({
						showValueHelp: true
					}).attachValueHelpRequest(this.onValueHelpRequestTaxCode, this).attachLiveChange(this.f4Edit, this),
					new sap.m.Input({
						editable: false
					}),
					new sap.m.Input({
						type: "Number"
					}).attachLiveChange(this.deselectitem, this),
					new sap.m.Input({
						showValueHelp: true
					}).attachValueHelpRequest(this.onValueHelpRequestHsnCode, this).attachLiveChange(this.f4Edit, this),
				]
			});
			this.byId("tblItemscn").addItem(item);
		},

		deselectitem: function(oevent) {
			oevent.getSource().getParent().setSelected(false);
		},

		// event handler for EL checkbox selection for credit note
		selectELcn: function(oEvent) {
			if (oEvent.getParameter("selected")) {
				this.el = "X";
			} else {
				this.el = "";
			}
			var plant = this.byId("txtPlantcn").getValue();

			if (parseInt(this._calculatedTotal) > 0) {
				var afilter = [];
				afilter = [new Filter("Werks", FilterOperator.EQ, plant),
					new Filter("InvVal", FilterOperator.EQ, this._calculatedTotal)
				];
				if (this.el === "X") {
					afilter.push(new Filter("EL", FilterOperator.EQ, this.el));
				}

				odataModel = this.getOwnerComponent().getModel();
				this.fillApprover1(afilter, function() {
					MessageToast.show("Approvers retrieved");
				}.bind(this));
			}
		},
		// function to calculate amount and tax based on data entered by user in line item, and fetching approvers
		onRowSelectcn: function(oevent) {
			var tbl = oevent.getSource();
			var totalcn = 0;
			var totaltax = 0;
			if (tbl.getSelectedItems().length > 0) {
				var aSel = tbl.getSelectedItems();
				aSel.forEach(function(oItem) {
					var oCells = oItem.getCells();
					var tax = 0;

					if (tbl.getId().includes("tblItemscnchng")) {
						totalcn += parseFloat(oCells[4].getValue());
						if (!oCells[3].getValue()) {
							tax = 0;
						} else {
							tax = parseFloat(oCells[3].getValue()) * parseFloat(oCells[4].getValue()) / 100;
						}
						totaltax += tax;
					} else {
						if (oCells[0].getValue() === "" || oCells[2].getValue() === "" || !parseInt(oCells[4].getValue()) || oCells[5].getValue() ===
							"") {
							MessageToast.show("Enter madatory values");
							oItem.setSelected(false);
						} else {
							totalcn += parseFloat(oCells[4].getValue());
							tax = parseFloat(oCells[3].getValue()) * parseFloat(oCells[4].getValue()) / 100;
							totaltax += tax;
						}
					}
				});
			}
			totalcn += totaltax;
			if (poFlag === 3) {
				sap.ui.getCore().byId("txtInvvaluechng").setValue(totalcn);
				sap.ui.getCore().byId("txtTaxchng").setValue(totaltax);
			} else {
				this.byId("txtInvvaluecn").setValue(totalcn);
				this.byId("txtTaxcn").setValue(totaltax);
			}
			this._calculatedTotal = totalcn;
			var afilter;

			afilter = [new Filter("InvVal", FilterOperator.EQ, totalcn),
				new Filter("Werks", FilterOperator.EQ, this.plant)
			];
			if (this.el === "X") {
				afilter.push(new Filter("EL", FilterOperator.EQ, this.el));
			}
			odataModel = this.getOwnerComponent().getModel();
			this.fillApprover1(afilter, function() {

			}.bind(this));
		},

		// function to validate mandatory values in credit note
		onValidatecn: function() {
			var frag = this.cnDialog;
			var isValid = true; // Initialize a flag for overall validation

			if (frag) {
				if (!this.byId("txtgstinvoicecn").getValue() || !this.byId("oinvoicedatecn").getValue() ||
					!this.byId("obusinessplacecn").getValue() || !this.byId("oseccodecn").getValue() ||
					!this.byId("txtcompanycn").getValue() || !this.byId("txtPlantcn").getValue() ||
					!this.byId("txtsuppnamecn").getValue() ||
					!this.byId("comboApprover1cn").getSelectedKey() || !this.byId("comboApprover2cn").getSelectedKey()) {
					isValid = false;
				}
				if (!isValid) {
					sap.m.MessageToast.show("Please fill in all mandatory fields.");
				}

				return isValid;
			}
		},

		// event handler to post data for credit note on click of create button
		onPostDatacn: function(oEvent) {
			var invoiceDate;
			var lifnr, name1, gstloc, gstno, bukrs, gstinvno, invref, invfy, werks, veninv,
				bupla, secode, invval, remText, totTax;

			if (!this.onValidatecn()) {
				return; // Stop further processing if validation fails
			}
			var ebeln = "",
				app1 = "",
				app2 = "",
				app3 = "";

			var el = this.el;
			remText = this.byId("oRemarkscn").getValue();
			app1 = this.byId("comboApprover1cn").getSelectedKey();
			app2 = this.byId("comboApprover2cn").getSelectedKey();
			app3 = this.byId("comboApprover3cn").getSelectedKey();
			lifnr = this.byId("txtsuppname1cn").getValue();
			name1 = this.byId("txtsuppnamecn").getValue();
			gstloc = this.byId("txtgstloccn").getValue();
			gstno = this.byId("txtgstncn").getValue();
			bukrs = this.byId("txtcompanycn").getValue();
			gstinvno = this.byId("txtgstinvoicecn").getValue();
			invoiceDate = this.byId("oinvoicedatecn").getValue();
			bupla = this.byId("obusinessplacecn").getValue();
			secode = this.byId("oseccodecn").getValue();
			invval = this.byId("txtInvvaluecn").getValue();
			totTax = this.byId("txtTaxcn").getValue();
			invref = this.byId("txtrefinvoicecn").getValue();
			invfy = this.byId("txtFy").getValue();
			werks = this.byId("txtPlantcn").getValue();
			veninv = this.byId("txtveninv").getValue();
			// return;
			if (parseInt(invval) <= 0) {
				MessageBox.show("Invalid invoice Amount : " + invval + " Please check");
				return;
			}
			if (invoiceDate && !invoiceDate.includes("-")) {
				invoiceDate = invoiceDate.substr(0, 4) + "-" + invoiceDate.substr(4, 2) + "-" + invoiceDate.substr(6, 2);
			}

			// Construct header object
			var oHeader = {
				"EL": el,
				"Xblnr": veninv,
				"Blart": "KG",
				"Lifnr": lifnr,
				"Name1": name1,
				"GstLocation": gstloc,
				"GstNo": gstno,
				"Bukrs": bukrs,
				"Invoice_Ref": invref,
				"Inv_Fisc_Year": invfy,
				"GstInvNo": gstinvno,
				"GstInvDate": invoiceDate,
				"BUPLA": bupla,
				"SECCODE": secode,
				"InvVal": invval,
				"TOTAL_TAX": totTax,
				"App1": app1,
				"App2": app2,
				"App3": app3,
				"Long_Text": remText,
				"HeaderToItem": [] // Initialize line items array
			};

			// Validate selected items
			var oTable;
			if (invref) {
				oTable = this.byId("tblrefItemscn");
			} else {
				oTable = this.byId("tblItemscn");
			}
			var aSelectedItems = oTable.getSelectedItems();
			if (aSelectedItems.length === 0) {
				MessageBox.error("Please select at least one line item.");
				return;
			}

			// Populate line items
			aSelectedItems.forEach(function(oItem) {
				var oCells = oItem.getCells();

				var gsrn, wbs, taxcd, hsn, gst;
				if (invref) {
					gsrn = oCells[0].getText();
					wbs = oCells[1].getText();
					taxcd = oCells[2].getText();
					hsn = oCells[5].getText();
					gst = oCells[3].getText();
				} else {
					gsrn = oCells[0].getValue();
					wbs = oCells[1].getValue();
					taxcd = oCells[2].getValue();
					hsn = oCells[5].getValue();
					gst = oCells[3].getValue();
				}

				oHeader.HeaderToItem.push({
					"GrnSrn": gsrn,
					"WBS_ELEMENT": wbs,
					"Quantity": "0.00",
					"RecQty": "0.00",
					"BalQty": "0.00",
					"Rate": "0.00",
					"GstPerc": gst,
					"Werks": werks,
					"Amount": oCells[4].getValue(),
					"TaxCode": taxcd,
					"HsnSac": hsn
				});
			});

			//  Post data to OData service
			var oModel = this.getOwnerComponent().getModel();
			BusyIndicator.show(0);
			oModel.create("/MMHEADERSet", oHeader, {
				success: function(oResponse) {
					BusyIndicator.hide();
					this.createdDoc = oResponse.Belnr;
					MessageBox.show("Credit Note posted successfully! Doc No : " + oResponse.Belnr);
					this.byId("uploadbtncn").setEnabled(true);
					this.byId("createbtncn").setEnabled(false);
				}.bind(this),
				error: function(oError) {
					BusyIndicator.hide();
					var errMsg = "";
					try {
						errMsg = JSON.parse(oError.responseText).error.message.value;
					} catch (e) {
						errMsg = oError.responseText;
					}
					MessageBox.error("Error posting data: " + errMsg);
					// err._bMessageOpen = false;
				}.bind(this)
			});

		},
		
		
		
		//////////////////////this code sales datails screen //////////////////////////
		
  

        

         // ============== TABLE 1 FUNCTIONS ==============
        
//         onAddTable1: function () {
//             var oTable = this.byId("tblSalesTable1");
//    var currentCompanyCode = "";
//     if (this.ccfilter) {
//         currentCompanyCode = this.ccfilter;
//     }
//             // Create new row with Input controls
//             var oNewRow = new ColumnListItem({
//                 cells: [
//                     // new Input({ value: "", placeholder: "Cross Charge" }),
//              new sap.m.Select({
//         items: [
//             new sap.ui.core.Item({key: "Yes", text: "Yes"}),
//             new sap.ui.core.Item({key: "No", text: "No"})
//         ],
//         forceSelection: true,
//         width: "100%",
//         change: function(oEvent) {
//             var sValue = oEvent.getParameter("selectedItem").getKey();
//             sap.m.MessageToast.show("Cross Charge: " + sValue);
//         }
//     }),
    
                   
//                    new Input({ 
//                 value: "", 
//                 placeholder: "Company Code",
//                 showValueHelp: true,
//                 valueHelpRequest: this.onTableCompanyCodeHelp.bind(this) // Multi-select wala
//                 // Agar single select chahiye toh: valueHelpRequest: this.onValueHelpCompanyCodeSingle.bind(this)
//             }),
//                     new Input({ 
//                 value: "", 
//                 placeholder: "Business Place",
//                 showValueHelp: true,
//                 valueHelpRequest: this.onTableBusinessPlaceHelp.bind(this), // Multi-select wala
//                 enabled: true // Initially disabled, Company Code select hone ke baad enable hoga
//             }),
//                   new Input({ 
//                 value: "", 
//                 placeholder: "Section Code",
//                 showValueHelp: true,
//                 valueHelpRequest: this.onTableSectionCodeHelp.bind(this),
//                 enabled: true,
//                 liveChange: function(oEvent) {
//                     // Agar manual entry kar rahe ho toh validate karo
//                     var value = oEvent.getParameter("value");
//                     if (value && value.includes(" ")) {
//                         MessageToast.show("Section Code cannot contain spaces");
//                         oEvent.getSource().setValue("");
//                     }
//                 }
//             }),
//                     new Input({ 
//                         value: "", 
//                         placeholder: "Customer Code",
//                         showValueHelp: true,
//                         valueHelpRequest: this.onValueHelpCustomerCode.bind(this)
//                     }),
//                      new Input({ 
//                 value: "", 
//                 placeholder: "Plant",
//                 showValueHelp: true,
//                 valueHelpRequest: this.onTablePlantHelp.bind(this),
//                 enabled: true, // Company Code select hone ke baad enable hoga
//                 change: function(oEvent) {
//                     // Plant change hone par WBS Element ko enable karo
//                     var plantValue = oEvent.getParameter("value");
//                     var oRow = oEvent.getSource().getParent();
//                     var aCells = oRow.getCells();
//                     var wbsCell = aCells[6]; // WBS Element column
                    
//                     if (plantValue) {
//                         wbsCell.setEnabled(true);
//                         wbsCell.setShowValueHelp(true);
                        
//                         // Customer Code ko bhi enable karo
//                         var customerCell = aCells[4]; // Customer Code column
//                         customerCell.setEnabled(true);
//                         customerCell.setShowValueHelp(true);
//                     } else {
//                         wbsCell.setEnabled(false);
//                         wbsCell.setShowValueHelp(false);
//                     }
//                 }
//             }),
//                     new Input({ 
//                         value: "", 
//                         placeholder: "WBS Element",
//                         showValueHelp: true,
//                         valueHelpRequest: this.onValueHelpWBS.bind(this)
//                     }),
//                     new Input({ 
//                         value: "", 
//                         placeholder: "HSN/SAC",
//                         showValueHelp: true,
//                         valueHelpRequest: this.onValueHelpHSN.bind(this)
//                     }),
//                     new Input({ 
//                         value: "", 
//                         placeholder: "Approver 1",
//                         showValueHelp: true,
//                         valueHelpRequest: this.onValueHelpApprover.bind(this)
//                     }),
//                     new Input({ 
//                         value: "", 
//                         placeholder: "Approver 2",
//                         showValueHelp: true,
//                         valueHelpRequest: this.onValueHelpApprover.bind(this)
//                     }),
//                     new Input({ 
//                         value: "", 
//                         placeholder: "Approver 3",
//                         showValueHelp: true,
//                         valueHelpRequest: this.onValueHelpApprover.bind(this)
//                     }),
//                     new Input({ 
//                         value: "", 
//                         placeholder: "Initiator",
//                         showValueHelp: true,
//                         valueHelpRequest: this.onValueHelpInitiator.bind(this)
//                     }),
//                     new Input({ 
//                         value: "", 
//                         placeholder: "Expense Approver 1",
//                         showValueHelp: true,
//                         valueHelpRequest: this.onValueHelpApprover.bind(this)
//                     }),
//                     new Input({ 
//                         value: "", 
//                         placeholder: "Expense Approver 2",
//                         showValueHelp: true,
//                         valueHelpRequest: this.onValueHelpApprover.bind(this)
//                     }),
//                     new Input({ 
//                         value: "", 
//                         placeholder: "Expense Approver 3",
//                         showValueHelp: true,
//                         valueHelpRequest: this.onValueHelpApprover.bind(this)
//                     }),
//                     new Input({ value: "", placeholder: "Attachment" })
//                 ]
//             });

//             // Add row to table
//             oTable.addItem(oNewRow);

//             // Update count
//             this._table1Count++;
//             this.byId("table1Count").setText(this._table1Count.toString());

//             MessageToast.show("New row added to Table 1");
//         },

        onDeleteTable1: function (oEvent) {
            var oItem = oEvent.getParameter("listItem");
            var oTable = this.byId("tblSalesTable1");
            
            // Remove item
            oTable.removeItem(oItem);
            
            // Update count
            this._table1Count--;
            this.byId("table1Count").setText(this._table1Count.toString());

            MessageToast.show("Row deleted from Table 1");
        },

        // ============== TABLE 2 FUNCTIONS ==============
        
        // onAddTable2: function () {
        //     var oTable = this.byId("tblSalesTable2");

        //     // Create new row with Input controls
        //     var oNewRow = new ColumnListItem({
        //         cells: [
        //             new Input({ 
        //                 value: "", 
        //                 placeholder: "GL Account",
        //                 showValueHelp: true,
        //                 valueHelpRequest: this.onValueHelpGL.bind(this),
        //                 change: this.onGLAccountChange.bind(this)
        //             }),
        //             new Input({ 
        //                 value: "", 
        //                 placeholder: "GL Name",
        //                 editable: false 
        //             }),
        //             new Input({ 
        //                 value: "", 
        //                 placeholder: "Tax Code",
        //                 showValueHelp: true,
        //                 valueHelpRequest: this.onValueHelpTaxCode.bind(this)
        //             }),
        //             new Input({ 
        //                 value: "0", 
        //                 placeholder: "Qty",
        //                 type: sap.m.InputType.Number,
        //                 change: this.onQuantityRateChange.bind(this)
        //             }),
        //             new Input({ value: "", placeholder: "Unit" }),
        //             new Input({ 
        //                 value: "0", 
        //                 placeholder: "Rate",
        //                 type: sap.m.InputType.Number,
        //                 change: this.onQuantityRateChange.bind(this)
        //             }),
        //             new Input({ 
        //                 value: "0", 
        //                 placeholder: "GST %",
        //                 type: sap.m.InputType.Number,
        //                 change: this.onQuantityRateChange.bind(this)
        //             }),
        //             new Input({ 
        //                 value: "0.00", 
        //                 editable: false 
        //             }),
        //             new Input({ 
        //                 value: "0.00", 
        //                 editable: false 
        //             }),
        //             new Input({ 
        //                 value: "0.00", 
        //                 editable: false 
        //             }),
        //             new Input({ 
        //                 value: "", 
        //                 placeholder: "Sales GL",
        //                 showValueHelp: true,
        //                 valueHelpRequest: this.onValueHelpGL.bind(this)
        //             }),
        //             new Input({ 
        //                 value: "", 
        //                 placeholder: "Sales GL Desc",
        //                 editable: false 
        //             }),
        //             new Input({ 
        //                 value: "", 
        //                 placeholder: "Sales Tax",
        //                 showValueHelp: true,
        //                 valueHelpRequest: this.onValueHelpTaxCode.bind(this)
        //             }),
        //             new Input({ 
        //                 value: "", 
        //                 placeholder: "Profit Centre",
        //                 showValueHelp: true,
        //                 valueHelpRequest: this.onValueHelpProfitCenter.bind(this)
        //             }),
        //             new Input({ 
        //                 value: "", 
        //                 placeholder: "Expense Approver",
        //                 showValueHelp: true,
        //                 valueHelpRequest: this.onValueHelpApprover.bind(this)
        //             }),
        //             new Input({ value: "", placeholder: "Attachment" })
        //         ]
        //     });

        //     // Add row to table
        //     oTable.addItem(oNewRow);

        //     // Update count
        //     this._table2Count++;
        //     this.byId("table2Count").setText(this._table2Count.toString());

        //     MessageToast.show("New row added to Table 2");
        // },
onAddTable1: function () {
    var oTable = this.byId("tblSalesTable1");

    // Create new row with Input controls
    var oNewRow = new ColumnListItem({
        cells: [
            new sap.m.Select({
                items: [
                    new sap.ui.core.Item({key: "Yes", text: "Yes"}),
                    new sap.ui.core.Item({key: "No", text: "No"})
                ],
                forceSelection: true,
                width: "100%"
            }),
            
            new Input({ 
                value: "", 
                placeholder: "Company Code",
                showValueHelp: true,
                valueHelpRequest: this.onTableCompanyCodeHelp.bind(this) // ✅ ADD .bind(this) HERE
            }),
            new Input({ 
                value: "", 
                placeholder: "Business Place",
                showValueHelp: true,
                valueHelpRequest: this.onTableBusinessPlaceHelp.bind(this) // ✅ ADD .bind(this) HERE
            }),
            new Input({ 
                value: "", 
                placeholder: "Section Code",
                showValueHelp: true,
                valueHelpRequest: this.onTableSectionCodeHelp.bind(this) // ✅ ADD .bind(this) HERE
            }),
            new Input({ 
                value: "", 
                placeholder: "Customer Code",
                showValueHelp: true,
                valueHelpRequest: this.onValueHelpCustomerCode.bind(this) // ✅ ADD .bind(this) HERE
            }),
            new Input({ 
                value: "", 
                placeholder: "Plant",
                showValueHelp: true,
                valueHelpRequest: this.onTablePlantHelp.bind(this) // ✅ ADD .bind(this) HERE
            }),
            new Input({ 
                value: "", 
                placeholder: "WBS Element",
                showValueHelp: true,
                valueHelpRequest: this.onValueHelpRequestCostCenter.bind(this) // ✅ ADD .bind(this) HERE
            }),
            new Input({ 
                value: "", 
                placeholder: "HSN/SAC",
                showValueHelp: true,
                valueHelpRequest: this.onValueHelpRequestHsnCodewpo.bind(this) // ✅ ADD .bind(this) HERE
            }),
            new sap.m.Select({
                width: "100%",
                forceSelection: false,
                items: []
            }),
            new sap.m.Select({
                width: "100%",
                forceSelection: false,
                items: []
            }),
            new sap.m.Select({
                width: "100%",
                forceSelection: false,
                items: []
            }),
            new Input({ 
                value: "", 
                placeholder: "Initiator",
                showValueHelp: true,
                valueHelpRequest: this.onValueHelpInitiator.bind(this) // ✅ ADD .bind(this) HERE
            }),
            new Select({
                width: "100%",
                forceSelection: false,
                required: true,
                items: []
            }),
            new Select({
                width: "100%",
                forceSelection: false,
                required: true,
                items: []
            }),
            new Select({
                width: "100%",
                forceSelection: false,
                required: false,
                items: []
            }),
            new Input({ value: "", placeholder: "Attachment" })
        ]
    });

    // Add row to table
    oTable.addItem(oNewRow);
    
    // Update count
    if (!this._table1Count) {
        this._table1Count = 0;
    }
    this._table1Count++;
    this.byId("table1Count").setText(this._table1Count.toString());

    MessageToast.show("New row added to Table 1");
},
onAddTable2: function() {
    var oTable = this.byId("tblSalesTable2");

    // Create new row with Input controls
    var oNewRow = new ColumnListItem({
        cells: [
            new Input({ 
                value: "", 
                placeholder: "GL Account",
                showValueHelp: true,
                valueHelpRequest: this.onValueHelpRequestGlac.bind(this), // ✅ ADD .bind(this)
                required: true,
                change: this.onGLAccountManualChange.bind(this) // ✅ ADD .bind(this)
            }),
            
            new Input({ 
                value: "", 
                placeholder: "GL Name",
                editable: false 
            }),
            
            new Input({ 
                value: "", 
                placeholder: "Tax Code",
                showValueHelp: true,
                valueHelpRequest: this.onValueHelpRequestTaxCode.bind(this), // ✅ ADD .bind(this)
                change: this.onTaxCodeChange.bind(this) // ✅ ADD .bind(this)
            }),
            
            new Input({ 
                value: "0", 
                placeholder: "Qty",
                type: sap.m.InputType.Number,
                change: this.onQuantityRateChange.bind(this) // ✅ ADD .bind(this)
            }),
            
            new Input({ value: "", placeholder: "Unit" }),
            
            new Input({ 
                value: "0", 
                placeholder: "Rate",
                type: sap.m.InputType.Number,
                change: this.onQuantityRateChange.bind(this) // ✅ ADD .bind(this)
            }),
            
            new Input({ 
                value: "0", 
                placeholder: "GST %",
                type: sap.m.InputType.Number,
                change: this.onQuantityRateChange.bind(this) // ✅ ADD .bind(this)
            }),
            
            new Input({ 
                value: "0.00", 
                editable: false 
            }),
            
            new Input({ 
                value: "0.00", 
                editable: false 
            }),
            
            new Input({ 
                value: "0.00", 
                editable: false 
            }),
            
            new Input({ 
                value: "", 
                placeholder: "Sales GL Account",
                showValueHelp: true,
                valueHelpRequest: this.onValueHelpRequestSalesGL.bind(this), // ✅ ADD .bind(this)
                change: this.onSalesGLAccountManualChange.bind(this) // ✅ ADD .bind(this)
            }),
            
            new Input({ 
                value: "", 
                placeholder: "Sales GL Description",
                editable: false 
            }),
            
            new Input({ 
                value: "", 
                placeholder: "Sales Tax Code",
                showValueHelp: true,
                valueHelpRequest: this.onValueHelpRequestTaxCode.bind(this) // ✅ ADD .bind(this)
            }),
            
            new Input({ 
                value: "", 
                placeholder: "Profit Centre",
                showValueHelp: true,
                valueHelpRequest: this.onValueHelpRequestProfitCenter.bind(this) // ✅ ADD .bind(this)
            })
        ]
    });

    // Add row to table
    oTable.addItem(oNewRow);

    // Update count
    if (!this._table2Count) {
        this._table2Count = 0;
    }
    this._table2Count++;
    this.byId("table2Count").setText(this._table2Count.toString());

    MessageToast.show("New row added to Table 2");
},
        onDeleteTable2: function (oEvent) {
            var oItem = oEvent.getParameter("listItem");
            var oTable = this.byId("tblSalesTable2");
            
            // Remove item
            oTable.removeItem(oItem);
            
            // Update count
            this._table2Count--;
            this.byId("table2Count").setText(this._table2Count.toString());

            MessageToast.show("Row deleted from Table 2");
        },

        // ============== CALCULATION FUNCTIONS ==============
        
        onQuantityRateChange: function (oEvent) {
            var oSource = oEvent.getSource();
            var oRow = oSource.getParent(); // Get the ColumnListItem
            var aCells = oRow.getCells();

            // Get values (indexes: 3=Qty, 5=Rate, 6=GST%, 7=Amount, 8=GSTAmount, 9=Total)
            var fRecQty = parseFloat(aCells[3].getValue()) || 0;
            var fRate = parseFloat(aCells[5].getValue()) || 0;
            var fGST = parseFloat(aCells[6].getValue()) || 0;

            // Calculate Amount (Qty * Rate)
            var fAmount = fRecQty * fRate;

            // Calculate GST Amount
            var fGSTAmount = (fAmount * fGST) / 100;

            // Calculate Total Invoice Value
            var fTotalInvoiceValue = fAmount + fGSTAmount;

            // Update calculated fields
            aCells[7].setValue(fAmount.toFixed(2));
            aCells[8].setValue(fGSTAmount.toFixed(2));
            aCells[9].setValue(fTotalInvoiceValue.toFixed(2));
        },

        onGLAccountChange: function (oEvent) {
            var oSource = oEvent.getSource();
            var oRow = oSource.getParent();
            var aCells = oRow.getCells();
            var sGLAccount = oEvent.getParameter("value");

            // Fetch GL Name from backend or set dummy value
            if (sGLAccount) {
                // Here you can call OData service to get GL Name
                // For now, setting dummy value
                aCells[1].setValue("GL Description for " + sGLAccount);
            } else {
                aCells[1].setValue("");
            }
        },

        // ============== GET TABLE DATA FUNCTIONS ==============
        
        getTable1Data: function () {
            var oTable = this.byId("tblSalesTable1");
            var aItems = oTable.getItems();
            var aData = [];

            aItems.forEach(function (oItem) {
                var aCells = oItem.getCells();
                aData.push({
                    CrossCharge: aCells[0].getValue(),
                    CompanyCode: aCells[1].getValue(),
                    BusinessPlace: aCells[2].getValue(),
                    SectionCode: aCells[3].getValue(),
                    CustomerCode: aCells[4].getValue(),
                    Plant: aCells[5].getValue(),
                    WBSElement: aCells[6].getValue(),
                    HSN: aCells[7].getValue(),
                    SA1: aCells[8].getValue(),
                    SA2: aCells[9].getValue(),
                    SA3: aCells[10].getValue(),
                    SalesInitiator: aCells[11].getValue(),
                    EA1: aCells[12].getValue(),
                    EA2: aCells[13].getValue(),
                    EA3: aCells[14].getValue(),
                    SalesAttach: aCells[15].getValue()
                });
            });

            return aData;
        },

        getTable2Data: function () {
            var oTable = this.byId("tblSalesTable2");
            var aItems = oTable.getItems();
            var aData = [];

            aItems.forEach(function (oItem) {
                var aCells = oItem.getCells();
                aData.push({
                    GLAccount: aCells[0].getValue(),
                    GLName: aCells[1].getValue(),
                    TaxCode: aCells[2].getValue(),
                    RecQty: aCells[3].getValue(),
                    Unit: aCells[4].getValue(),
                    Rate: aCells[5].getValue(),
                    GST: aCells[6].getValue(),
                    Amount: aCells[7].getValue(),
                    GSTAmount: aCells[8].getValue(),
                    TotalInvoiceValue: aCells[9].getValue(),
                    SalesGL: aCells[10].getValue(),
                    SalesGLDesc: aCells[11].getValue(),
                    SalesTaxCode: aCells[12].getValue(),
                    ProfitCenter: aCells[13].getValue(),
                    EA3: aCells[14].getValue(),
                    SalesAttach: aCells[15].getValue()
                });
            });

            return aData;
        },

        // ============== VALUE HELP FUNCTIONS ==============
        
       
       

       // Customer Code F4 Help - Direct data display without validation


CreateWpoAddNew: function () {
    var oTable = this.byId("tblSalesTableWPo");
    var that = this; // 保存 this 的引用

    // Create new row with Input controls
    var oNewRow = new ColumnListItem({
        cells: [
         new sap.m.Select({
        items: [
            new sap.ui.core.Item({key: "Yes", text: "Yes"}),
            new sap.ui.core.Item({key: "No", text: "No"})
        ],
        forceSelection: true,
        width: "100%",
        change: function(oEvent) {
            var sValue = oEvent.getParameter("selectedItem").getKey();
            sap.m.MessageToast.show("Cross Charge: " + sValue);
        }
    }),
            new Input({ 
                value: "", 
                placeholder: "Company Code",
                showValueHelp: true,
                valueHelpRequest: (oEvent) => {
                
                    this.onValueHelpCompanyCode(oEvent);
                }
            }),
            new Input({ 
                value: "", 
                placeholder: "Business Place",
                showValueHelp: true,
                valueHelpRequest: (oEvent) => {
                    this.onValueHelpBusinessPlace(oEvent);
                }
            }),
            new Input({ 
                value: "", 
                placeholder: "Section Code",
                showValueHelp: true,
                valueHelpRequest: (oEvent) => {
                    this.onValueHelpSectionCode(oEvent);
                }
            }),
            // new Input({ 
            //     value: "", 
            //     placeholder: "Customer Code",
            //     showValueHelp: true,
            //     valueHelpRequest: (oEvent) => {
            //         this.onValueHelpCustomerCode(oEvent);
            //     }
            // }),
			new Input({ 
    value: "", 
    placeholder: "Customer Code",
    showValueHelp: true,
    valueHelpRequest: this.onValueHelpCustomerCode.bind(this)
}),

            new Input({ 
                value: "", 
                placeholder: "Plant",
                showValueHelp: true,
                valueHelpRequest: (oEvent) => {
                    this.onValueHelpPlant(oEvent);
                }
            }),
            new Input({ 
                value: "", 
                placeholder: "WBS Element",
                showValueHelp: true,
                valueHelpRequest: (oEvent) => {
                    this.onValueHelpRequestCostCenter(oEvent);
                }
            }),
            new Input({ 
                value: "", 
                placeholder: "HSN/SAC",
                showValueHelp: true,
                valueHelpRequest: (oEvent) => {
                    this.onValueHelpRequestHsnCodewpo(oEvent);
                }
            }),
            new sap.m.Select({
                width: "100%",
                forceSelection: false,
                change: (oEvent) => {
                    this.onSalesApprover1Change(oEvent);
                },
                items: []
            }),
            new sap.m.Select({
                width: "100%",
                forceSelection: false,
                change: (oEvent) => {
                    this.onSalesApprover2Change(oEvent);
                },
                items: []
            }),
            new sap.m.Select({
                width: "100%",
                forceSelection: false,
                change: (oEvent) => {
                    this.onSalesApprover3Change(oEvent);
                },
                items: []
            }),
            new Input({ 
                value: "", 
                placeholder: "Initiator",
                showValueHelp: true,
                valueHelpRequest: (oEvent) => {
                    this.onValueHelpInitiator(oEvent);
                }
            }),
            new Select({
                id: this.createId("expApprover1_"),
                width: "100%",
                forceSelection: false,
                required: true,
                items: []
            }),
            new Select({
                id: this.createId("expApprover2_"),
                width: "100%",
                forceSelection: false,
                required: true,
                items: []
            }),
            new Select({
                id: this.createId("expApprover3_"),
                width: "100%",
                forceSelection: false,
                required: false,
                items: []
            }),
            new Input({ value: "", placeholder: "Attachment" })
        ]
    });

    // Add row to table
    oTable.addItem(oNewRow);
    
    // 调用方法填充下拉框
    if (this.populateApproverDropdownsForRow) {
        this.populateApproverDropdownsForRow(oNewRow);
    }
    
    // Update count
    if (this._table1Count === undefined) {
        this._table1Count = 0;
    }
    this._table1Count++;
    this.byId("table1Count").setText(this._table1Count.toString());

    MessageToast.show("New row added to Table 1");
},
  
//   CreateWpoAddNew: function () {
//             var oTable = this.byId("tblSalesTableWPo");

//             // Create new row with Input controls
//             var oNewRow = new ColumnListItem({
//                 cells: [
//                     new Input({ value: "", placeholder: "Cross Charge" }),
//                     new Input({ 
//                         value: "", 
//                         placeholder: "Company Code",
//                         showValueHelp: true,
//                         valueHelpRequest: this.onValueHelpCompanyCode.bind(this)
//                     }),
//                     new Input({ 
//                         value: "", 
//                         placeholder: "Business Place",
//                         showValueHelp: true,
//                         valueHelpRequest: this.onValueHelpBusinessPlace.bind(this)
//                     }),
//                     new Input({ 
//                         value: "", 
//                         placeholder: "Section Code",
//                         showValueHelp: true,
//                         valueHelpRequest: this.onValueHelpSectionCode.bind(this)
//                     }),
//                     new Input({ 
//                         value: "", 
//                         placeholder: "Customer Code",
//                         showValueHelp: true,
//                         valueHelpRequest: this.onValueHelpCustomerCode.bind(this)
//                     }),
//                     new Input({ 
//                         value: "", 
//                         placeholder: "Plant",
//                         showValueHelp: true,
//                         valueHelpRequest: this.onValueHelpPlant.bind(this)
//                     }),
//                     new Input({ 
//                         value: "", 
//                         placeholder: "WBS Element",
//                         showValueHelp: true,
//                         valueHelpRequest: this.onValueHelpRequestCostCenter.bind(this)
//                     }),
//                     new Input({ 
//                         value: "", 
//                         placeholder: "HSN/SAC",
//                         showValueHelp: true,
//                         valueHelpRequest: this.onValueHelpRequestHsnCodewpo.bind(this)
//                     }),
//                       // Sales Approver 1 - Select dropdown
//             new sap.m.Select({
//                 width: "100%",
//                 forceSelection: false,
//                 change: this.onSalesApprover1Change.bind(this),
//                 items: [] // Will be populated dynamically
//             }),
//             // Sales Approver 2 - Select dropdown
//             new sap.m.Select({
//                 width: "100%",
//                 forceSelection: false,
//                 change: this.onSalesApprover2Change.bind(this),
//                 items: []
//             }),
//             // Sales Approver 3 - Select dropdown
//             new sap.m.Select({
//                 width: "100%",
//                 forceSelection: false,
//                 change: this.onSalesApprover3Change.bind(this),
//                 items: []
//             }),
//                     new Input({ 
//                         value: "", 
//                         placeholder: "Initiator",
//                         showValueHelp: true,
//                         valueHelpRequest: this.onValueHelpInitiator.bind(this)
//                     }),
//                   new Select({
//                 id: this.createId("expApprover1_"), // Unique ID
//                 width: "100%",
//                 forceSelection: false,
//                 required: true,
//                 items: [] // Will be populated with data from /APPROVER1Set
//             }),
            
//             // ✅ Expense Approver 2 - Select dropdown (SAME AS YOUR SMARTFORM)
//             new Select({
//                 id: this.createId("expApprover2_"), // Unique ID
//                 width: "100%",
//                 forceSelection: false,
//                 required: true,
//                 items: [] // Will be populated with data from /APPROVER2Set
//             }),
            
//             // ✅ Expense Approver 3 - Select dropdown (SAME AS YOUR SMARTFORM)
//             new Select({
//                 id: this.createId("expApprover3_"), // Unique ID
//                 width: "100%",
//                 forceSelection: false,
//                 required: false, // Same as your smartform - required="false"
//                 items: [] // Will be populated with data from /APPROVER3Set
//             }),
//                     new Input({ value: "", placeholder: "Attachment" })
//                 ]
//             });

//             // Add row to table
//             oTable.addItem(oNewRow);
// this.populateApproverDropdownsForRow(oNewRow);
//             // Update count
//             this._table1Count++;
//             this.byId("table1Count").setText(this._table1Count.toString());

//             MessageToast.show("New row added to Table 1");
//         },
   //onAddTableWpo: function () {
   //         var oTable = this.byId("tblSalesTableWpo");

   //         // Create new row with Input controls
   //         var oNewRow = new ColumnListItem({
   //             cells: [
   //                  new Input({ 
   //             value: "", 
   //             placeholder: "GL Account",
   //             showValueHelp: true,
   //             valueHelpRequest: this.onValueHelpRequestGlac.bind(this),
   //             required: true,
   //             change: this.onGLAccountChange.bind(this)
   //         }),
   //           new Input({ 
   //                     value: "", 
   //                     placeholder: "GL Name",
   //                     editable: false 
   //                 }),
   //         new Input({ 
   //             value: "", 
   //             placeholder: "Tax Code",
   //             showValueHelp: true,
   //             valueHelpRequest: this.onValueHelpRequestTaxCode.bind(this),
   //             change: this.onTaxCodeChange.bind(this)
   //         }),
                  
                  
   //                 new Input({ 
   //                     value: "0", 
   //                     placeholder: "Qty",
   //                     type: sap.m.InputType.Number,
   //                     change: this.onQuantityRateChange.bind(this)
   //                 }),
   //                 new Input({ value: "", placeholder: "Unit" }),
   //                 new Input({ 
   //                     value: "0", 
   //                     placeholder: "Rate",
   //                     type: sap.m.InputType.Number,
   //                     change: this.onQuantityRateChange.bind(this)
   //                 }),
   //                 new Input({ 
   //                     value: "0", 
   //                     placeholder: "GST %",
   //                     type: sap.m.InputType.Number,
   //                     change: this.onQuantityRateChange.bind(this)
   //                 }),
   //                 new Input({ 
   //                     value: "0.00", 
   //                     editable: false 
   //                 }),
   //                 new Input({ 
   //                     value: "0.00", 
   //                     editable: false 
   //                 }),
   //                 new Input({ 
   //                     value: "0.00", 
   //                     editable: false 
   //                 }),
   //                 new Input({ 
   //                     value: "", 
   //                     placeholder: "Sales GL",
   //                     showValueHelp: true,
   //                     // valueHelpRequest: this.onValueHelpGL.bind(this)
   //                 }),
   //                 new Input({ 
   //                     value: "", 
   //                     placeholder: "Sales GL Desc",
   //                     editable: false 
   //                 }),
   //                 new Input({ 
   //                     value: "", 
   //                     placeholder: "Sales Tax",
   //                     showValueHelp: true,
   //                     valueHelpRequest: this.onValueHelpTaxCode.bind(this)
   //                 }),
   //                 new Input({ 
   //                     value: "", 
   //                     placeholder: "Profit Centre",
   //                     showValueHelp: true,
   //                     valueHelpRequest: this.onValueHelpProfitCenter.bind(this)
   //                 }),
   //                 new Input({ 
   //                     value: "", 
   //                     placeholder: "Expense Approver",
   //                     showValueHelp: true,
   //                     valueHelpRequest: this.onValueHelpApprover.bind(this)
   //                 }),
   //                 new Input({ value: "", placeholder: "Attachment" }),
                  
   //             ]
   //         });
            

   //         // Add row to table
   //         oTable.addItem(oNewRow);

   //         // Update count
   //         this._table2Count++;
   //         this.byId("table2Count").setText(this._table2Count.toString());

   //         MessageToast.show("New row added to Table 2");
   //     },
   onAddTableWpo: function() {
    var oTable = this.byId("tblSalesTableWpo");

    // Create new row with Input controls
    var oNewRow = new ColumnListItem({
        cells: [
            // GL Account - Input with F4
     new Input({ 
                value: "", 
                placeholder: "GL Account",
                showValueHelp: true,
                valueHelpRequest: this.onValueHelpRequestGlac.bind(this), // Regular GL
                required: true,
                change: function(oEvent) {
                    this.onGLAccountManualChange(oEvent);
                }.bind(this)
            }),
            
            //  Column 1: GL Name (Auto-filled from Regular GL)
            new Input({ 
                value: "", 
                placeholder: "GL Name",
                editable: false 
            }),
            // Tax Code - Input with F4
            new Input({ 
                value: "", 
                placeholder: "Tax Code",
                showValueHelp: true,
                valueHelpRequest: this.onValueHelpRequestTaxCode.bind(this),
                change: function(oEvent) {
                    this.onTaxCodeChange(oEvent);
                }.bind(this)
            }),
            
            // Received Qty - Input with number type
            new Input({ 
                value: "0", 
                placeholder: "Qty",
                type: sap.m.InputType.Number,
                change: function(oEvent) {
                    this.onQuantityRateChange(oEvent);
                }.bind(this)
            }),
            
            // Unit
            new Input({ 
                value: "", 
                placeholder: "Unit"
            }),
            
            // Rate - Input with number type
            new Input({ 
                value: "0", 
                placeholder: "Rate",
                type: sap.m.InputType.Number,
                change: function(oEvent) {
                    this.onQuantityRateChange(oEvent);
                }.bind(this)
            }),
            
            // GST % - Input with number type
            new Input({ 
                value: "0", 
                placeholder: "GST %",
                type: sap.m.InputType.Number,
                change: function(oEvent) {
                    this.onQuantityRateChange(oEvent);
                }.bind(this)
            }),
            
            // Amount - Auto-calculated
            new Input({ 
                value: "0.00", 
                editable: false 
            }),
            
            // Tax Amount - Auto-calculated
            new Input({ 
                value: "0.00", 
                editable: false 
            }),
            
            // Total Invoice Value - Auto-calculated
            new Input({ 
                value: "0.00", 
                editable: false 
            }),
            
       new Input({ 
    value: "", 
    placeholder: "Sales GL Account",
    showValueHelp: true,
    valueHelpRequest: this.onValueHelpRequestSalesGL.bind(this), // ✅ ALAG F4 HELP
    change: function(oEvent) {
        this.onSalesGLAccountManualChange(oEvent);
    }.bind(this)
}),
new Input({ 
    value: "", 
    placeholder: "Sales GL Description",
    editable: false 
}),
            
      
            
            // Sales Tax Code - Input with F4
            new Input({ 
                value: "", 
                placeholder: "Sales Tax Code",
                showValueHelp: true,
                valueHelpRequest: this.onValueHelpRequestTaxCode.bind(this)
            }),
            
            // Profit Centre - Input with F4
            new Input({ 
                value: "", 
                placeholder: "Profit Centre",
                showValueHelp: true,
                valueHelpRequest: function(oEvent) {
                    this.onValueHelpRequestProfitCenter(oEvent);
                }.bind(this)
            })
        ]
    });

    // Add row to table
    oTable.addItem(oNewRow);

    // Update count
    this._table2Count++;
    this.byId("table2Count1").setText(this._table2Count.toString());

    MessageToast.show("New row added to Table 2");
},
     
onTableCompanyCodeHelp: function(oEvent) {
    var oInput = oEvent.getSource();
    
    // Store the input for later use
    this._currentTableInput = oInput;
    
    // Dialog create karo with MULTI-SELECT
    if (!this._companyCodeDialog) {
        this._companyCodeDialog = new sap.m.Dialog({
            title: "Select Company Code (Multiple Selection)",
            contentWidth: "500px",
            beginButton: new sap.m.Button({
                text: "Select",
                press: function() {
                    this.onSelectMultipleCompanyCodes();
                }.bind(this)
            }),
            endButton: new sap.m.Button({
                text: "Cancel",
                press: function() {
                    this._companyCodeDialog.close();
                    this._currentTableInput = null;
                }.bind(this)
            })
        });

        // Search field
        var searchField = new sap.m.SearchField({
            placeholder: "Search Company Code or Description",
            liveChange: this.onSearchCC.bind(this)
        });
        this._companyCodeDialog.addContent(searchField);

        // Table with MULTI-SELECT mode
        this._companyTable = new sap.m.Table({
            mode: "MultiSelect", // YEH CHANGE KARO - SingleSelect se MultiSelect
            columns: [
                new sap.m.Column({ 
                    header: new sap.m.Label({ text: "Company Code" }) 
                }),
                new sap.m.Column({ 
                    header: new sap.m.Label({ text: "Company Name" }) 
                })
            ],
            items: {
                path: '/COMPANYCODESet',
                template: new sap.m.ColumnListItem({
                    // Multi-select ke liye type nahi lagana
                    cells: [
                        new sap.m.Text({ text: "{BUKRS}" }),
                        new sap.m.Text({ text: "{BUTXT}" })
                    ]
                })
            }
        });
        this._companyCodeDialog.addContent(this._companyTable);
        this.getView().addDependent(this._companyCodeDialog);
    }
    
    // Reset previous selections
    this._companyTable.removeSelections();
    this._companyCodeDialog.getContent()[0].setValue(""); // Clear search field
    
    // Model set aur dialog open karo
    this._companyCodeDialog.setModel(cModel);
    this._companyCodeDialog.open();
},

onSelectMultipleCompanyCodes: function() {
    var selectedItems = this._companyTable.getSelectedItems();
    
    if (selectedItems.length > 0 && this._currentTableInput) {
        // Multiple company codes ko comma-separated string mein combine karo
        var selectedCodes = [];
        var selectedNames = [];
        
        selectedItems.forEach(function(oItem) {
            var companyCode = oItem.getCells()[0].getText();
            var companyName = oItem.getCells()[1].getText();
            selectedCodes.push(companyCode);
            selectedNames.push(companyName);
        });
        
        // Comma separated values
        var codesString = selectedCodes.join(", ");
        var namesString = selectedNames.join(", ");
        
        // Table ke input mein values dalo
        this._currentTableInput.setValue(codesString);
        
        // Debugging
        console.log("Selected Company Codes:", codesString);
        console.log("Selected Company Names:", namesString);
        
        MessageToast.show(selectedCodes.length + " company code(s) selected");
    } else {
        MessageToast.show("Please select at least one company code");
        return;
    }
    
    this._companyCodeDialog.close();
    this._currentTableInput = null;
},

// Aur agar tumhe har row ke liye separate F4 chahiye, toh yeh function use karo:
onValueHelpCompanyCodeSingle: function(oEvent) {
    var oInput = oEvent.getSource();
    
    // Single selection ke liye
    if (!this._singleCompanyCodeDialog) {
        this._singleCompanyCodeDialog = new sap.m.Dialog({
            title: "Select Company Code",
            contentWidth: "500px",
            beginButton: new sap.m.Button({
                text: "Select",
                press: function() {
                    var selectedItems = this._singleCompanyTable.getSelectedItems();
                    if (selectedItems.length > 0) {
                        var companyCode = selectedItems[0].getCells()[0].getText();
                        var companyName = selectedItems[0].getCells()[1].getText();
                        
                        // Pehle wali value clear karo aur nayi value set karo
                        oInput.setValue(companyCode);
                        
                        // Agar tumhe company name bhi store karna ho
                        var oRow = oInput.getParent();
                        var aCells = oRow.getCells();
                        // Company name store karne ke liye koi hidden field use karo
                        
                        MessageToast.show("Selected: " + companyCode);
                    }
                    this._singleCompanyCodeDialog.close();
                }.bind(this)
            }),
            endButton: new sap.m.Button({
                text: "Cancel",
                press: function() {
                    this._singleCompanyCodeDialog.close();
                }.bind(this)
            })
        });

        var searchField = new sap.m.SearchField({
            placeholder: "Search Company Code",
            liveChange: function(oEvent) {
                var query = oEvent.getParameter("newValue");
                var binding = this._singleCompanyTable.getBinding("items");
                
                if (query) {
                    var filters = [
                        new Filter("BUKRS", FilterOperator.Contains, query),
                        new Filter("BUTXT", FilterOperator.Contains, query)
                    ];
                    binding.filter(new sap.ui.model.Filter(filters, false));
                } else {
                    binding.filter([]);
                }
            }.bind(this)
        });
        this._singleCompanyCodeDialog.addContent(searchField);

        this._singleCompanyTable = new sap.m.Table({
            mode: "SingleSelect", // Single selection
            columns: [
                new sap.m.Column({ header: new sap.m.Label({ text: "Company Code" }) }),
                new sap.m.Column({ header: new sap.m.Label({ text: "Company Name" }) })
            ],
            items: {
                path: '/COMPANYCODESet',
                template: new sap.m.ColumnListItem({
                    type: "Active", // Clickable rows
                    cells: [
                        new sap.m.Text({ text: "{BUKRS}" }),
                        new sap.m.Text({ text: "{BUTXT}" })
                    ]
                })
            }
        });
        this._singleCompanyCodeDialog.addContent(this._singleCompanyTable);
        this.getView().addDependent(this._singleCompanyCodeDialog);
    }
    
    this._singleCompanyCodeDialog.setModel(cModel);
    this._singleCompanyCodeDialog.open();
},
// Table ke liye Business Place F4 Help
onTableBusinessPlaceHelp: function(oEvent) {
    var oInput = oEvent.getSource();
    
    // Store current input
    this._currentTableInput = oInput;
    
    // Use existing Business Place dialog with MULTI-SELECT
    if (!this._oBusinessPlaceDialog) {
        this._oBusinessPlaceDialog = new sap.m.Dialog({
            title: "Select Business Place (Multiple Selection)",
            contentWidth: "60%",
            beginButton: new sap.m.Button({
                text: "Select",
                press: function() {
                    this.onSelectMultipleBusinessPlaces();
                }.bind(this)
            }),
            endButton: new sap.m.Button({
                text: "Cancel",
                press: function() {
                    this._oBusinessPlaceDialog.close();
                    this._currentTableInput = null;
                }.bind(this)
            })
        });

        // Search field
        var searchField = new sap.m.SearchField({
            placeholder: "Search Business Place",
            liveChange: function(oEvent) {
                var query = oEvent.getParameter("newValue");
                var binding = this._businessPlaceTable.getBinding("items");
                
                if (query) {
                    var filters = [
                        new Filter("BPLACE", FilterOperator.Contains, query),
                        new Filter("BUKRS", FilterOperator.Contains, query)
                    ];
                    binding.filter(new sap.ui.model.Filter(filters, false));
                } else {
                    binding.filter([]);
                }
            }.bind(this)
        });
        this._oBusinessPlaceDialog.addContent(searchField);

        // Table with MULTI-SELECT
        this._businessPlaceTable = new sap.m.Table({
            mode: "MultiSelect",
            columns: [
                new sap.m.Column({
                    header: new sap.m.Text({
                        text: "Company Code"
                    })
                }),
                new sap.m.Column({
                    header: new sap.m.Text({
                        text: "Business Place"
                    })
                })
            ]
        });
        this._oBusinessPlaceDialog.addContent(this._businessPlaceTable);

        this.getView().addDependent(this._oBusinessPlaceDialog);
    }
    
    // Clear previous selections
    this._businessPlaceTable.removeSelections();
    
    // Fetch data based on selected Company Code
    var oRow = oInput.getParent();
    var aCells = oRow.getCells();
    var companyCodeCell = aCells[1]; // Company Code column (index 1)
    var companyCode = companyCodeCell.getValue();
    
    if (!companyCode) {
        MessageToast.show("Please select Company Code first");
        return;
    }
    
    this.ccfilter = companyCode;
    
    // Fetch data from OData service
    var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");
    var afilters = [new Filter("BUKRS", FilterOperator.EQ, companyCode)];
    
    oModel.read("/BUPLACESet", {
        filters: afilters,
        success: function(oData) {
            if (oData && oData.results && oData.results.length > 0) {
                var otableModel = new sap.ui.model.json.JSONModel();
                otableModel.setData({
                    businessPlaces: oData.results
                });
                
                this._businessPlaceTable.setModel(otableModel);
                this._businessPlaceTable.bindItems({
                    path: "/businessPlaces",
                    template: new sap.m.ColumnListItem({
                        cells: [
                            new sap.m.Text({
                                text: "{BUKRS}"
                            }),
                            new sap.m.Text({
                                text: "{BPLACE}"
                            })
                        ]
                    })
                });
                
                this._oBusinessPlaceDialog.open();
            } else {
                sap.m.MessageToast.show("No Business Places found for Company Code: " + companyCode);
            }
        }.bind(this),
        error: function(oError) {
            sap.m.MessageToast.show("Error fetching Business Places");
        }
    });
},

onSelectMultipleBusinessPlaces: function() {
    var selectedItems = this._businessPlaceTable.getSelectedItems();
    
    if (selectedItems.length > 0 && this._currentTableInput) {
        // Multiple business places ko comma-separated string mein combine karo
        var selectedPlaces = [];
        
        selectedItems.forEach(function(oItem) {
            var businessPlace = oItem.getCells()[1].getText(); // Business Place column
            selectedPlaces.push(businessPlace);
        });
        
        // Comma separated values
        var placesString = selectedPlaces.join(", ");
        
        // Table ke input mein values dalo
        this._currentTableInput.setValue(placesString);
        
        MessageToast.show(selectedPlaces.length + " business place(s) selected");
    } else {
        MessageToast.show("Please select at least one Business Place");
        return;
    }
    
    this._oBusinessPlaceDialog.close();
    this._currentTableInput = null;
},
// Table ke liye Section Code F4 Help (Multi-Select)
onTableSectionCodeHelp: function(oEvent) {
    var oInput = oEvent.getSource();
    
    // Store current input
    this._currentTableInput = oInput;
    
    // Dialog create karo MULTI-SELECT ke liye
    if (!this._tableSectionCodeDialog) {
        this._tableSectionCodeDialog = new sap.m.Dialog({
            title: "Select Section Code (Multiple Selection)",
            contentWidth: "50%",
            beginButton: new sap.m.Button({
                text: "Select",
                press: function() {
                    this.onSelectMultipleSectionCodes();
                }.bind(this)
            }),
            endButton: new sap.m.Button({
                text: "Cancel",
                press: function() {
                    this._tableSectionCodeDialog.close();
                    this._currentTableInput = null;
                }.bind(this)
            })
        });

        // Search field
        var searchField = new sap.m.SearchField({
            placeholder: "Search Section Code",
            liveChange: function(oEvent) {
                var query = oEvent.getParameter("newValue");
                var binding = this._sectionCodeTable.getBinding("items");
                
                if (query) {
                    var filters = [
                        new Filter("SECCODE", FilterOperator.Contains, query)
                    ];
                    binding.filter(new sap.ui.model.Filter(filters, false));
                } else {
                    binding.filter([]);
                }
            }.bind(this)
        });
        this._tableSectionCodeDialog.addContent(searchField);

        // Table with MULTI-SELECT
        this._sectionCodeTable = new sap.m.Table({
            mode: "MultiSelect",
            columns: [
                new sap.m.Column({
                    header: new sap.m.Text({
                        text: "Section Code"
                    })
                }),
                new sap.m.Column({
                    header: new sap.m.Text({
                        text: "Description"
                    })
                })
            ]
        });
        this._tableSectionCodeDialog.addContent(this._sectionCodeTable);

        this.getView().addDependent(this._tableSectionCodeDialog);
    }
    
    // Clear previous selections
    this._sectionCodeTable.removeSelections();
    this._tableSectionCodeDialog.getContent()[0].setValue(""); // Clear search
    
    // Check Company Code first
    var oRow = oInput.getParent();
    var aCells = oRow.getCells();
    var companyCodeCell = aCells[1]; // Company Code column (index 1)
    var companyCode = companyCodeCell.getValue();
    
    if (!companyCode) {
        MessageToast.show("Please select Company Code first");
        return;
    }
    
    // Fetch Section Codes from OData service
    var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");
    var afilters = [new Filter("BUKRS", FilterOperator.EQ, companyCode)];
    
    oModel.read("/SECODESet", {
        filters: afilters,
        success: function(oData) {
            if (oData && oData.results && oData.results.length > 0) {
                var oJSONModel = new sap.ui.model.json.JSONModel();
                oJSONModel.setData({
                    sectionCodes: oData.results
                });
                
                this._sectionCodeTable.setModel(oJSONModel);
                this._sectionCodeTable.bindItems({
                    path: "/sectionCodes",
                    template: new sap.m.ColumnListItem({
                        cells: [
                            new sap.m.Text({
                                text: "{SECCODE}"
                            }),
                            new sap.m.Text({
                                text: "{BUKRS}" // Ya description field agar available ho
                            })
                        ]
                    })
                });
                
                this._tableSectionCodeDialog.open();
            } else {
                sap.m.MessageToast.show("No Section Codes found for Company Code: " + companyCode);
            }
        }.bind(this),
        error: function(oError) {
            sap.m.MessageToast.show("Error fetching Section Codes");
        }
    });
},

// Multiple Section Codes select karne ka function
onSelectMultipleSectionCodes: function() {
    var selectedItems = this._sectionCodeTable.getSelectedItems();
    
    if (selectedItems.length > 0 && this._currentTableInput) {
        // Multiple section codes ko comma-separated string mein combine karo
        var selectedCodes = [];
        
        selectedItems.forEach(function(oItem) {
            var sectionCode = oItem.getCells()[0].getText(); // Section Code column
            selectedCodes.push(sectionCode);
        });
        
        // Comma separated values
        var codesString = selectedCodes.join(", ");
        
        // Table ke input mein values dalo
        this._currentTableInput.setValue(codesString);
        
        MessageToast.show(selectedCodes.length + " section code(s) selected");
    } else {
        MessageToast.show("Please select at least one Section Code");
        return;
    }
    
    this._tableSectionCodeDialog.close();
    this._currentTableInput = null;
},
// Table ke liye Plant F4 Help (Multi-Select)
onTablePlantHelp: function(oEvent) {
    var oInput = oEvent.getSource();
    
    // Store current input
    this._currentTableInput = oInput;
    
    // Dialog create karo MULTI-SELECT ke liye
    if (!this._tablePlantDialog) {
        this._tablePlantDialog = new sap.m.Dialog({
            title: "Select Plant (Multiple Selection)",
            contentWidth: "50%",
            beginButton: new sap.m.Button({
                text: "Select",
                press: function() {
                    this.onSelectMultiplePlants();
                }.bind(this)
            }),
            endButton: new sap.m.Button({
                text: "Cancel",
                press: function() {
                    this._tablePlantDialog.close();
                    this._currentTableInput = null;
                }.bind(this)
            })
        });

        // Search field
        var searchField = new sap.m.SearchField({
            placeholder: "Search Plant or Description",
            liveChange: function(oEvent) {
                var query = oEvent.getParameter("newValue");
                var binding = this._plantTable.getBinding("items");
                
                if (query) {
                    var filters = [
                        new Filter("WERKS", FilterOperator.Contains, query),
                        new Filter("NAME1", FilterOperator.Contains, query)
                    ];
                    binding.filter(new sap.ui.model.Filter(filters, false));
                } else {
                    binding.filter([]);
                }
            }.bind(this)
        });
        this._tablePlantDialog.addContent(searchField);

        // Table with MULTI-SELECT
        this._plantTable = new sap.m.Table({
            mode: "MultiSelect",
            columns: [
                new sap.m.Column({
                    header: new sap.m.Text({
                        text: "Plant"
                    })
                }),
                new sap.m.Column({
                    header: new sap.m.Text({
                        text: "Description"
                    })
                })
            ]
        });
        this._tablePlantDialog.addContent(this._plantTable);

        this.getView().addDependent(this._tablePlantDialog);
    }
    
    // Clear previous selections
    this._plantTable.removeSelections();
    this._tablePlantDialog.getContent()[0].setValue(""); // Clear search
    
    // Check Company Code first (optional, agar dependency ho)
    var oRow = oInput.getParent();
    var aCells = oRow.getCells();
    var companyCodeCell = aCells[1]; // Company Code column (index 1)
    var companyCode = companyCodeCell.getValue();
    
    // Fetch Plants from OData service
    var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");
    var afilters = [];
    
    // Agar Company Code select kiya hai, toh filter lagao
    if (companyCode) {
        afilters.push(new Filter("BUKRS", FilterOperator.EQ, companyCode));
    }
    
    oModel.read("/PLANTSet", {
        filters: afilters,
        success: function(oData) {
            if (oData && oData.results && oData.results.length > 0) {
                var oJSONModel = new sap.ui.model.json.JSONModel();
                oJSONModel.setData({
                    plants: oData.results
                });
                
                this._plantTable.setModel(oJSONModel);
                this._plantTable.bindItems({
                    path: "/plants",
                    template: new sap.m.ColumnListItem({
                        cells: [
                            new sap.m.Text({
                                text: "{WERKS}"
                            }),
                            new sap.m.Text({
                                text: "{NAME1}"
                            })
                        ]
                    })
                });
                
                this._tablePlantDialog.open();
            } else {
                if (companyCode) {
                    sap.m.MessageToast.show("No Plants found for Company Code: " + companyCode);
                } else {
                    sap.m.MessageToast.show("No Plants available");
                }
            }
        }.bind(this),
        error: function(oError) {
            sap.m.MessageToast.show("Error fetching Plants");
        }
    });
},

// Multiple Plants select karne ka function
onSelectMultiplePlants: function() {
    var selectedItems = this._plantTable.getSelectedItems();
    
    if (selectedItems.length > 0 && this._currentTableInput) {
        // Multiple plants ko comma-separated string mein combine karo
        var selectedPlants = [];
        var selectedDescriptions = [];
        
        selectedItems.forEach(function(oItem) {
            var plantCode = oItem.getCells()[0].getText(); // Plant Code column
            var plantDesc = oItem.getCells()[1].getText(); // Plant Description column
            selectedPlants.push(plantCode);
            selectedDescriptions.push(plantDesc);
        });
        
        // Comma separated values
        var plantsString = selectedPlants.join(", ");
        
        // Table ke input mein values dalo
        this._currentTableInput.setValue(plantsString);
        
        // Optional: Plant descriptions ko store karo (hidden field mein)
        var oRow = this._currentTableInput.getParent();
        var aCells = oRow.getCells();
        
        MessageToast.show(selectedPlants.length + " plant(s) selected");
        
        // WBS Element field ko enable karo (agar dependency ho)
        this.enableWBSFieldAfterPlant(oRow);
        
    } else {
        MessageToast.show("Please select at least one Plant");
        return;
    }
    
    this._tablePlantDialog.close();
    this._currentTableInput = null;
},

// Plant select hone ke baad WBS Element field enable kare
enableWBSFieldAfterPlant: function(oRow) {
    var aCells = oRow.getCells();
    var wbsCell = aCells[6]; // WBS Element column (index 6)
    
    if (wbsCell && wbsCell.setEnabled) {
        wbsCell.setEnabled(true);
        wbsCell.setShowValueHelp(true);
        wbsCell.setPlaceholder("Select WBS Element");
    }
},
// Company Code change hone par automatically Business Place fetch kare
// this code for without po screen //////////////////////

// onValueHelpCustomerCode: function(oEvent) {
//     var oView = this.getView();
//     var oInput = oEvent.getSource();
    
//     // Store current input reference
//     this._currentCustomerInput = oInput;
    
//     // Create dialog if it doesn't exist
//     if (!this._customerCodeDialog) {
//         this._customerCodeDialog = new sap.m.Dialog({
//             title: "Select Customer Code",
//             contentWidth: "60%",
//             beginButton: new sap.m.Button({
//                 text: "Select",
//                 press: function() {
//                     this.onSelectCustomerCode();
//                 }.bind(this)
//             }),
//             endButton: new sap.m.Button({
//                 text: "Cancel",
//                 press: function() {
//                     this._customerCodeDialog.close();
//                     this._currentCustomerInput = null;
//                 }.bind(this)
//             })
//         });

//         // Search field
//         var searchField = new sap.m.SearchField({
//             placeholder: "Search Customer Code or Name",
//             liveChange: function(oEvent) {
//                 var query = oEvent.getParameter("newValue");
//                 var binding = this._customerTable.getBinding("items");
                
//                 if (query) {
//                     var filters = [
//                         new Filter("Kunnr", FilterOperator.Contains, query),
//                         new Filter("Name1", FilterOperator.Contains, query)
//                     ];
//                     binding.filter(new sap.ui.model.Filter(filters, false));
//                 } else {
//                     binding.filter([]);
//                 }
//             }.bind(this)
//         });
//         this._customerCodeDialog.addContent(searchField);

//         // Table with customer data
//         this._customerTable = new sap.m.Table({
//             mode: "SingleSelectMaster",
//             columns: [
//                 new sap.m.Column({
//                     header: new sap.m.Label({
//                         text: "Customer Code"
//                     })
//                 }),
//                 new sap.m.Column({
//                     header: new sap.m.Label({
//                         text: "Customer Name"
//                     })
//                 })
//             ]
//         });
//         this._customerCodeDialog.addContent(this._customerTable);
//         this.getView().addDependent(this._customerCodeDialog);
//     }
    
//     // Clear previous selections and search
//     this._customerTable.removeSelections();
//     this._customerCodeDialog.getContent()[0].setValue("");
    
//     // Get Company Code and Plant if available (optional filtering)
//     var oRow = oInput.getParent();
//     var aCells = oRow.getCells();
//     var companyCode = aCells[1].getValue(); // Company Code column
//     var plant = aCells[5].getValue(); // Plant column
    
//     // ✅ CORRECTED: Use Sales Invoice OData service
//     var oSalesModel = new sap.ui.model.odata.v2.ODataModel(
//         "/sap/opu/odata/sap/ZFI_SALES_INVOICE_SRV/",
//         {
//             useBatch: false
//         }
//     );
    
//     // Build filters - optional based on what's selected
//     var aFilters = [];
//     if (companyCode) {
//         aFilters.push(new Filter("Bukrs", FilterOperator.EQ, companyCode));
//     }
//     if (plant) {
//         aFilters.push(new Filter("Werks", FilterOperator.EQ, plant));
//     }
    
//     // Show busy indicator
//     sap.ui.core.BusyIndicator.show(0);
    
//     // ✅ CORRECTED: Use CustomerSet from Sales Invoice service
//     oSalesModel.read("/CustomerSet", {
//         filters: aFilters,
//         success: function(oData) {
//             sap.ui.core.BusyIndicator.hide();
            
//             if (oData && oData.results && oData.results.length > 0) {
//                 var oCustomerModel = new sap.ui.model.json.JSONModel();
//                 oCustomerModel.setData({
//                     customers: oData.results
//                 });
                
//                 this._customerTable.setModel(oCustomerModel);
//                 this._customerTable.bindItems({
//                     path: "/customers",
//                     template: new sap.m.ColumnListItem({
//                         type: "Active",
//                         cells: [
//                             new sap.m.Text({
//                                 text: "{Kunnr}"
//                             }),
//                             new sap.m.Text({
//                                 text: "{Name1}"
//                             })
//                         ]
//                     })
//                 });
                
//                 // Add item press event
//                 this._customerTable.attachItemPress(function(oEvent) {
//                     var oSelectedItem = oEvent.getParameter("listItem");
//                     this._handleCustomerSelection(oSelectedItem);
//                 }.bind(this));
                
//                 this._customerCodeDialog.open();
//                 MessageToast.show(oData.results.length + " customers loaded");
//             } else {
//                 sap.m.MessageToast.show("No customer data available");
//             }
//         }.bind(this),
//         error: function(oError) {
//             sap.ui.core.BusyIndicator.hide();
//             var errMsg = "";
//             try {
//                 errMsg = JSON.parse(oError.responseText).error.message.value;
//             } catch (e) {
//                 errMsg = "Error fetching customer data";
//             }
//             sap.m.MessageBox.error(errMsg);
//         }
//     });
// },

// Handle customer selection from dialog
// onSelectCustomerCode: function() {
//     var selectedItems = this._customerTable.getSelectedItems();
    
//     if (selectedItems.length > 0 && this._currentCustomerInput) {
//         this._handleCustomerSelection(selectedItems[0]);
//     } else {
//         MessageToast.show("Please select a customer");
//         return;
//     }
// },

// Process selected customer
// _handleCustomerSelection: function(oSelectedItem) {
//     if (!oSelectedItem || !this._currentCustomerInput) {
//         return;
//     }
    
//     var oContext = oSelectedItem.getBindingContext();
    
//     // Get customer details
//     var sCustomerCode = oContext.getProperty("Kunnr");
//     var sCustomerName = oContext.getProperty("Name1");
    
//     // Set customer code in input field
//     this._currentCustomerInput.setValue(sCustomerCode);
    
//     // Store customer name as tooltip
//     this._currentCustomerInput.setTooltip(sCustomerName);
    
//     MessageToast.show("Customer selected: " + sCustomerCode + " - " + sCustomerName);
    
//     // Close dialog and cleanup
//     this._customerCodeDialog.close();
//     this._currentCustomerInput = null;
// },
// ✅ FINAL WORKING CODE - Replace your onValueHelpCustomerCode function
onValueHelpCustomerCode: function(oEvent) {
    var oView = this.getView();
    var oInput = oEvent.getSource();
    
    // Store current input reference
    this._currentCustomerInput = oInput;
    
    // Create dialog if it doesn't exist
    if (!this._customerCodeDialog) {
        this._customerCodeDialog = new sap.m.Dialog({
            title: "Select Customer Code",
            contentWidth: "60%",
            beginButton: new sap.m.Button({
                text: "Select",
                press: function() {
                    var selectedItems = this._customerTable.getSelectedItems();
                    if (selectedItems.length > 0) {
                        this._handleCustomerSelection(selectedItems[0]);
                    } else {
                        MessageToast.show("Please select a customer");
                    }
                }.bind(this)
            }),
            endButton: new sap.m.Button({
                text: "Cancel",
                press: function() {
                    this._customerCodeDialog.close();
                    this._currentCustomerInput = null;
                }.bind(this)
            })
        });

        // Search field
        var searchField = new sap.m.SearchField({
            placeholder: "Search Customer Code or Name",
            liveChange: function(oEvent) {
                var query = oEvent.getParameter("newValue");
                var binding = this._customerTable.getBinding("items");
                
                if (query) {
                    var filters = [
                        new Filter("Kunnr", FilterOperator.Contains, query),
                        new Filter("Name1", FilterOperator.Contains, query)
                    ];
                    binding.filter(new sap.ui.model.Filter(filters, false));
                } else {
                    binding.filter([]);
                }
            }.bind(this)
        });
        this._customerCodeDialog.addContent(searchField);

        // Table with customer data
        this._customerTable = new sap.m.Table({
            mode: "SingleSelectMaster",
            columns: [
                new sap.m.Column({
                    header: new sap.m.Label({
                        text: "Customer Code"
                    })
                }),
                new sap.m.Column({
                    header: new sap.m.Label({
                        text: "Customer Name"
                    })
                })
               
            ]
        });
        this._customerCodeDialog.addContent(this._customerTable);
        this.getView().addDependent(this._customerCodeDialog);
    }
    
    // Clear previous selections and search
    this._customerTable.removeSelections();
    this._customerCodeDialog.getContent()[0].setValue("");
    
    // Get Company Code and Plant if available (optional filtering)
    var oRow = oInput.getParent();
    var aCells = oRow.getCells();
    var companyCode = aCells[1].getValue(); // Company Code column
    var plant = aCells[5].getValue(); // Plant column
    
    // Use Sales Invoice OData service
    var oSalesModel = new sap.ui.model.odata.v2.ODataModel(
        "/sap/opu/odata/sap/ZFI_SALES_INVOICE_SRV/",
        {
            useBatch: false
        }
    );
    
    // Build filters
    var aFilters = [];
    if (companyCode) {
        aFilters.push(new Filter("BUKRS", FilterOperator.EQ, companyCode));
    }
    // if (plant) {
    //     aFilters.push(new Filter("Werks", FilterOperator.EQ, plant));
    // }
    
    // Show busy indicator
    sap.ui.core.BusyIndicator.show(0);
    
    console.log("=== Fetching CustomerSet ===");
    console.log("URL: /sap/opu/odata/sap/ZFI_SALES_INVOICE_SRV/CustomerSet");
    
    //  Read CustomerSet
    oSalesModel.read("/CustomerSet", {
        filters: aFilters,
        success: function(oData) {
            sap.ui.core.BusyIndicator.hide();
            
            console.log("✓ CustomerSet Response:", oData);
            console.log("✓ Total Customers:", oData.results ? oData.results.length : 0);
            
            if (oData && oData.results && oData.results.length > 0) {
                console.log("✓ First Customer:", oData.results[0]);
                
                var oCustomerModel = new sap.ui.model.json.JSONModel();
                oCustomerModel.setData({
                    customers: oData.results
                });
                
                this._customerTable.setModel(oCustomerModel);
                this._customerTable.bindItems({
                    path: "/customers",
                    template: new sap.m.ColumnListItem({
                        type: "Active",
                        cells: [
                            new sap.m.Text({
                                text: "{Kunnr}"
                            }),
                            new sap.m.Text({
                                text: "{Name1}"
                            }),
                            new sap.m.Text({
                                text: "{Ort01}"
                            })
                        ]
                    })
                });
                
                // Add item press event
                this._customerTable.attachItemPress(function(oEvent) {
                    var oSelectedItem = oEvent.getParameter("listItem");
                    this._handleCustomerSelection(oSelectedItem);
                }.bind(this));
                
                this._customerCodeDialog.open();
                MessageToast.show(oData.results.length + " customers loaded");
            } else {
                sap.m.MessageToast.show("No customers found");
            }
        }.bind(this),
        error: function(oError) {
            sap.ui.core.BusyIndicator.hide();
            console.error("✗ CustomerSet Error:", oError);
            
            var errMsg = "Error fetching customers";
            try {
                errMsg = JSON.parse(oError.responseText).error.message.value;
            } catch (e) {
                errMsg = oError.message || "Unknown error";
            }
            sap.m.MessageBox.error(errMsg);
        }
    });
},

// ✅ Handle customer selection - Auto-fill Customer Name
_handleCustomerSelection: function(oSelectedItem) {
    if (!oSelectedItem || !this._currentCustomerInput) {
        return;
    }
    
    var oContext = oSelectedItem.getBindingContext();
    
    // Get customer details from OData response
    var sCustomerCode = oContext.getProperty("Kunnr");
    var sCustomerName = oContext.getProperty("Name1");
    var sCity = oContext.getProperty("Ort01") || "";
    
    console.log("Selected Customer:");
    console.log("- Code:", sCustomerCode);
    console.log("- Name:", sCustomerName);
    console.log("- City:", sCity);
    
    // ✅ Set customer code in current input field
    this._currentCustomerInput.setValue(sCustomerCode);
    
    // ✅ IMPORTANT: Auto-fill Customer Name in next column (if exists)
    var oRow = this._currentCustomerInput.getParent();
    var aCells = oRow.getCells();
    
    // Find current input's position in row
    var currentIndex = aCells.indexOf(this._currentCustomerInput);
    
    // Check if there's a "Customer Name" field next to Customer Code
    // Usually Customer Name would be in next column (currentIndex + 1)
    var nextCell = aCells[currentIndex + 1];
    
    if (nextCell && nextCell.setValue) {
        // ✅ Auto-fill Customer Name
        nextCell.setValue(sCustomerName);
        console.log("✓ Auto-filled Customer Name:", sCustomerName);
    }
    
    // Store full customer details as tooltip
    this._currentCustomerInput.setTooltip(
        sCustomerName + (sCity ? " | " + sCity : "")
    );
    
    MessageToast.show("Customer selected: " + sCustomerCode + " - " + sCustomerName);
    
    // Close dialog and cleanup
    this._customerCodeDialog.close();
    this._currentCustomerInput = null;
},

		//////////////////////////////end code//////////////////////////
		/////////////////////sales approver without po screen////////////////////////////
		// ============== SALES APPROVER DROPDOWN FUNCTIONS ==============

// Sales Approver 1 dropdown change event
onSalesApprover1Change: function(oEvent) {
    var oSelect = oEvent.getSource();
    var selectedKey = oSelect.getSelectedKey();
    
    if (selectedKey) {
        MessageToast.show("Sales Approver 1 selected: " + selectedKey);
    }
},

// Sales Approver 2 dropdown change event
onSalesApprover2Change: function(oEvent) {
    var oSelect = oEvent.getSource();
    var selectedKey = oSelect.getSelectedKey();
    
    if (selectedKey) {
        MessageToast.show("Sales Approver 2 selected: " + selectedKey);
    }
},

// Sales Approver 3 dropdown change event
onSalesApprover3Change: function(oEvent) {
    var oSelect = oEvent.getSource();
    var selectedKey = oSelect.getSelectedKey();
    
    if (selectedKey) {
        MessageToast.show("Sales Approver 3 selected: " + selectedKey);
    }
},

// Populate Sales Approver dropdowns when row is added or data changes
populateSalesApproverDropdowns: function(oRow) {
    if (!oRow) return;
    
    var aCells = oRow.getCells();
    
    // Get Plant and Invoice Value
    var plant = aCells[5].getValue(); // Plant column
    var invoiceValue = this._calculateTotalInvoiceValue();
    
    // Get Select controls (adjust indexes based on your table structure)
    var oApprover1Select = aCells[8]; // Sales Approver 1
    var oApprover2Select = aCells[9]; // Sales Approver 2
    var oApprover3Select = aCells[10]; // Sales Approver 3
    
    // Fetch and populate each dropdown
    if (oApprover1Select) {
        this._fetchAndPopulateApprover(1, plant, invoiceValue, oApprover1Select);
    }
    if (oApprover2Select) {
        this._fetchAndPopulateApprover(2, plant, invoiceValue, oApprover2Select);
    }
    if (oApprover3Select) {
        this._fetchAndPopulateApprover(3, plant, invoiceValue, oApprover3Select);
    }
},

// Fetch approver data and populate Select control
_fetchAndPopulateApprover: function(approverLevel, plant, invoiceValue, oSelectControl) {
    var oSalesModel = new sap.ui.model.odata.v2.ODataModel(
        "/sap/opu/odata/sap/ZFI_SALES_INVOICE_SRV/"
    );
    
    // Build entity set name
    var entitySet = "/Sales_App" + approverLevel + "Set";
    var fieldName = "Sales_App" + approverLevel;
    
    // Build filters
    var aFilters = [];
    if (plant) {
        aFilters.push(new Filter("Werks", FilterOperator.EQ, plant));
    }
    if (invoiceValue > 0) {
        aFilters.push(new Filter("InvVal", FilterOperator.EQ, invoiceValue));
    }
    
    oSalesModel.read(entitySet, {
        filters: aFilters,
        success: function(oData) {
            if (oData && oData.results && oData.results.length > 0) {
                // Clear existing items
                oSelectControl.destroyItems();
                
                // Add approvers to dropdown
                oData.results.forEach(function(approver) {
                    var approverName = approver[fieldName];
                    
                    oSelectControl.addItem(new sap.ui.core.Item({
                        key: approverName,
                        text: approverName
                    }));
                });
                
                // Auto-select first item if only one approver
                if (oData.results.length === 1) {
                    oSelectControl.setSelectedKey(oData.results[0][fieldName]);
                }
            } else {
                // Clear dropdown if no data
                oSelectControl.destroyItems();
            }
        },
        error: function(oError) {
            console.error("Error fetching approver " + approverLevel, oError);
        }
    });
},

// Calculate total invoice value from Table 2
_calculateTotalInvoiceValue: function() {
    var oTable2 = this.byId("tblSalesTableWpo");
    if (!oTable2) {
        return 0;
    }
    
    var aItems = oTable2.getItems();
    var totalValue = 0;
    
    aItems.forEach(function(oItem) {
        var aCells = oItem.getCells();
        // Total Invoice Value is at index 9
        var itemTotal = parseFloat(aCells[9].getValue()) || 0;
        totalValue += itemTotal;
    });
    
    return totalValue.toFixed(2);
},
		/////////////////////////////////end//////////////////////////////////////////////////
		// /////////////////////////////////////////////Comapny code without po//////////////
		onValueHelpCompanyCode: function(oEvent) {
    var oInput = oEvent.getSource();
    
    // Store the input for later use
    this._currentTableInput = oInput;
    
    // Dialog create karo with MULTI-SELECT
    if (!this._companyCodeDialog) {
        this._companyCodeDialog = new sap.m.Dialog({
            title: "Select Company Code (Multiple Selection)",
            contentWidth: "500px",
            beginButton: new sap.m.Button({
                text: "Select",
                press: function() {
                    this.onSelectMultipleCompanyCodes();
                }.bind(this)
            }),
            endButton: new sap.m.Button({
                text: "Cancel",
                press: function() {
                    this._companyCodeDialog.close();
                    this._currentTableInput = null;
                }.bind(this)
            })
        });

        // Search field
        var searchField = new sap.m.SearchField({
            placeholder: "Search Company Code or Description",
            liveChange: this.onSearchCC.bind(this)
        });
        this._companyCodeDialog.addContent(searchField);

        // Table with MULTI-SELECT mode
        this._companyTable = new sap.m.Table({
            mode: "MultiSelect", // YEH CHANGE KARO - SingleSelect se MultiSelect
            columns: [
                new sap.m.Column({ 
                    header: new sap.m.Label({ text: "Company Code" }) 
                }),
                new sap.m.Column({ 
                    header: new sap.m.Label({ text: "Company Name" }) 
                })
            ],
            items: {
                path: '/COMPANYCODESet',
                template: new sap.m.ColumnListItem({
                    // Multi-select ke liye type nahi lagana
                    cells: [
                        new sap.m.Text({ text: "{BUKRS}" }),
                        new sap.m.Text({ text: "{BUTXT}" })
                    ]
                })
            }
        });
        this._companyCodeDialog.addContent(this._companyTable);
        this.getView().addDependent(this._companyCodeDialog);
    }
    
    // Reset previous selections
    this._companyTable.removeSelections();
    this._companyCodeDialog.getContent()[0].setValue(""); // Clear search field
    
    // Model set aur dialog open karo
    this._companyCodeDialog.setModel(cModel);
    this._companyCodeDialog.open();
},
onValueHelpBusinessPlace: function(oEvent) {
    var oInput = oEvent.getSource();
    
    // Store current input
    this._currentTableInput = oInput;
    
    // Use existing Business Place dialog with MULTI-SELECT
    if (!this._oBusinessPlaceDialog) {
        this._oBusinessPlaceDialog = new sap.m.Dialog({
            title: "Select Business Place (Multiple Selection)",
            contentWidth: "60%",
            beginButton: new sap.m.Button({
                text: "Select",
                press: function() {
                    this.onSelectMultipleBusinessPlaces();
                }.bind(this)
            }),
            endButton: new sap.m.Button({
                text: "Cancel",
                press: function() {
                    this._oBusinessPlaceDialog.close();
                    this._currentTableInput = null;
                }.bind(this)
            })
        });

        // Search field
        var searchField = new sap.m.SearchField({
            placeholder: "Search Business Place",
            liveChange: function(oEvent) {
                var query = oEvent.getParameter("newValue");
                var binding = this._businessPlaceTable.getBinding("items");
                
                if (query) {
                    var filters = [
                        new Filter("BPLACE", FilterOperator.Contains, query),
                        new Filter("BUKRS", FilterOperator.Contains, query)
                    ];
                    binding.filter(new sap.ui.model.Filter(filters, false));
                } else {
                    binding.filter([]);
                }
            }.bind(this)
        });
        this._oBusinessPlaceDialog.addContent(searchField);

        // Table with MULTI-SELECT
        this._businessPlaceTable = new sap.m.Table({
            mode: "MultiSelect",
            columns: [
                new sap.m.Column({
                    header: new sap.m.Text({
                        text: "Company Code"
                    })
                }),
                new sap.m.Column({
                    header: new sap.m.Text({
                        text: "Business Place"
                    })
                })
            ]
        });
        this._oBusinessPlaceDialog.addContent(this._businessPlaceTable);

        this.getView().addDependent(this._oBusinessPlaceDialog);
    }
    
    // Clear previous selections
    this._businessPlaceTable.removeSelections();
    
    // Fetch data based on selected Company Code
    var oRow = oInput.getParent();
    var aCells = oRow.getCells();
    var companyCodeCell = aCells[1]; // Company Code column (index 1)
    var companyCode = companyCodeCell.getValue();
    
    if (!companyCode) {
        MessageToast.show("Please select Company Code first");
        return;
    }
    
    this.ccfilter = companyCode;
    
    // Fetch data from OData service
    var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");
    var afilters = [new Filter("BUKRS", FilterOperator.EQ, companyCode)];
    
    oModel.read("/BUPLACESet", {
        filters: afilters,
        success: function(oData) {
            if (oData && oData.results && oData.results.length > 0) {
                var otableModel = new sap.ui.model.json.JSONModel();
                otableModel.setData({
                    businessPlaces: oData.results
                });
                
                this._businessPlaceTable.setModel(otableModel);
                this._businessPlaceTable.bindItems({
                    path: "/businessPlaces",
                    template: new sap.m.ColumnListItem({
                        cells: [
                            new sap.m.Text({
                                text: "{BUKRS}"
                            }),
                            new sap.m.Text({
                                text: "{BPLACE}"
                            })
                        ]
                    })
                });
                
                this._oBusinessPlaceDialog.open();
            } else {
                sap.m.MessageToast.show("No Business Places found for Company Code: " + companyCode);
            }
        }.bind(this),
        error: function(oError) {
            sap.m.MessageToast.show("Error fetching Business Places");
        }
    });
},
onValueHelpSectionCode: function(oEvent) {
    var oInput = oEvent.getSource();
    
    // Store current input
    this._currentTableInput = oInput;
    
    // Dialog create karo MULTI-SELECT ke liye
    if (!this._tableSectionCodeDialog) {
        this._tableSectionCodeDialog = new sap.m.Dialog({
            title: "Select Section Code (Multiple Selection)",
            contentWidth: "50%",
            beginButton: new sap.m.Button({
                text: "Select",
                press: function() {
                    this.onSelectMultipleSectionCodes();
                }.bind(this)
            }),
            endButton: new sap.m.Button({
                text: "Cancel",
                press: function() {
                    this._tableSectionCodeDialog.close();
                    this._currentTableInput = null;
                }.bind(this)
            })
        });

        // Search field
        var searchField = new sap.m.SearchField({
            placeholder: "Search Section Code",
            liveChange: function(oEvent) {
                var query = oEvent.getParameter("newValue");
                var binding = this._sectionCodeTable.getBinding("items");
                
                if (query) {
                    var filters = [
                        new Filter("SECCODE", FilterOperator.Contains, query)
                    ];
                    binding.filter(new sap.ui.model.Filter(filters, false));
                } else {
                    binding.filter([]);
                }
            }.bind(this)
        });
        this._tableSectionCodeDialog.addContent(searchField);

        // Table with MULTI-SELECT
        this._sectionCodeTable = new sap.m.Table({
            mode: "MultiSelect",
            columns: [
                new sap.m.Column({
                    header: new sap.m.Text({
                        text: "Section Code"
                    })
                }),
                new sap.m.Column({
                    header: new sap.m.Text({
                        text: "Description"
                    })
                })
            ]
        });
        this._tableSectionCodeDialog.addContent(this._sectionCodeTable);

        this.getView().addDependent(this._tableSectionCodeDialog);
    }
    
    // Clear previous selections
    this._sectionCodeTable.removeSelections();
    this._tableSectionCodeDialog.getContent()[0].setValue(""); // Clear search
    
    // Check Company Code first
    var oRow = oInput.getParent();
    var aCells = oRow.getCells();
    var companyCodeCell = aCells[1]; // Company Code column (index 1)
    var companyCode = companyCodeCell.getValue();
    
    if (!companyCode) {
        MessageToast.show("Please select Company Code first");
        return;
    }
    
    // Fetch Section Codes from OData service
    var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");
    var afilters = [new Filter("BUKRS", FilterOperator.EQ, companyCode)];
    
    oModel.read("/SECODESet", {
        filters: afilters,
        success: function(oData) {
            if (oData && oData.results && oData.results.length > 0) {
                var oJSONModel = new sap.ui.model.json.JSONModel();
                oJSONModel.setData({
                    sectionCodes: oData.results
                });
                
                this._sectionCodeTable.setModel(oJSONModel);
                this._sectionCodeTable.bindItems({
                    path: "/sectionCodes",
                    template: new sap.m.ColumnListItem({
                        cells: [
                            new sap.m.Text({
                                text: "{SECCODE}"
                            }),
                            new sap.m.Text({
                                text: "{BUKRS}" // Ya description field agar available ho
                            })
                        ]
                    })
                });
                
                this._tableSectionCodeDialog.open();
            } else {
                sap.m.MessageToast.show("No Section Codes found for Company Code: " + companyCode);
            }
        }.bind(this),
        error: function(oError) {
            sap.m.MessageToast.show("Error fetching Section Codes");
        }
    });
},
onValueHelpPlant: function(oEvent) {
    var oInput = oEvent.getSource();
    
    // Store current input
    this._currentTableInput = oInput;
    
    // Dialog create karo MULTI-SELECT ke liye
    if (!this._tablePlantDialog) {
        this._tablePlantDialog = new sap.m.Dialog({
            title: "Select Plant (Multiple Selection)",
            contentWidth: "50%",
            beginButton: new sap.m.Button({
                text: "Select",
                press: function() {
                    this.onSelectMultiplePlants();
                }.bind(this)
            }),
            endButton: new sap.m.Button({
                text: "Cancel",
                press: function() {
                    this._tablePlantDialog.close();
                    this._currentTableInput = null;
                }.bind(this)
            })
        });

        // Search field
        var searchField = new sap.m.SearchField({
            placeholder: "Search Plant or Description",
            liveChange: function(oEvent) {
                var query = oEvent.getParameter("newValue");
                var binding = this._plantTable.getBinding("items");
                
                if (query) {
                    var filters = [
                        new Filter("WERKS", FilterOperator.Contains, query),
                        new Filter("NAME1", FilterOperator.Contains, query)
                    ];
                    binding.filter(new sap.ui.model.Filter(filters, false));
                } else {
                    binding.filter([]);
                }
            }.bind(this)
        });
        this._tablePlantDialog.addContent(searchField);

        // Table with MULTI-SELECT
        this._plantTable = new sap.m.Table({
            mode: "MultiSelect",
            columns: [
                new sap.m.Column({
                    header: new sap.m.Text({
                        text: "Plant"
                    })
                }),
                new sap.m.Column({
                    header: new sap.m.Text({
                        text: "Description"
                    })
                })
            ]
        });
        this._tablePlantDialog.addContent(this._plantTable);

        this.getView().addDependent(this._tablePlantDialog);
    }
    
    // Clear previous selections
    this._plantTable.removeSelections();
    this._tablePlantDialog.getContent()[0].setValue(""); // Clear search
    
    // Check Company Code first (optional, agar dependency ho)
    var oRow = oInput.getParent();
    var aCells = oRow.getCells();
    var companyCodeCell = aCells[1]; // Company Code column (index 1)
    var companyCode = companyCodeCell.getValue();
    
    // Fetch Plants from OData service
    var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");
    var afilters = [];
    
    // Agar Company Code select kiya hai, toh filter lagao
    if (companyCode) {
        afilters.push(new Filter("BUKRS", FilterOperator.EQ, companyCode));
    }
    
    oModel.read("/PLANTSet", {
        filters: afilters,
        success: function(oData) {
            if (oData && oData.results && oData.results.length > 0) {
                var oJSONModel = new sap.ui.model.json.JSONModel();
                oJSONModel.setData({
                    plants: oData.results
                });
                
                this._plantTable.setModel(oJSONModel);
                this._plantTable.bindItems({
                    path: "/plants",
                    template: new sap.m.ColumnListItem({
                        cells: [
                            new sap.m.Text({
                                text: "{WERKS}"
                            }),
                            new sap.m.Text({
                                text: "{NAME1}"
                            })
                        ]
                    })
                });
                
                this._tablePlantDialog.open();
            } else {
                if (companyCode) {
                    sap.m.MessageToast.show("No Plants found for Company Code: " + companyCode);
                } else {
                    sap.m.MessageToast.show("No Plants available");
                }
            }
        }.bind(this),
        error: function(oError) {
            sap.m.MessageToast.show("Error fetching Plants");
        }
    });
},
// onValueHelpCustomerCode: function(oEvent) {
//     var oInput = oEvent.getSource();
    
//     // Store current input reference
//     this._currentCustomerInput = oInput;
    
//     // Create dialog if it doesn't exist
//     if (!this._customerCodeDialog) {
//         this._customerCodeDialog = new sap.m.Dialog({
//             title: "Select Customer Code",
//             contentWidth: "60%",
//             beginButton: new sap.m.Button({
//                 text: "Select",
//                 press: function() {
//                     var selectedItems = this._customerTable.getSelectedItems();
//                     if (selectedItems.length > 0) {
//                         var customerCode = selectedItems[0].getCells()[0].getText();
//                         var customerName = selectedItems[0].getCells()[1].getText();
                        
//                         this._currentCustomerInput.setValue(customerCode);
//                         MessageToast.show("Customer selected: " + customerCode);
//                     }
//                     this._customerCodeDialog.close();
//                     this._currentCustomerInput = null;
//                 }.bind(this)
//             }),
//             endButton: new sap.m.Button({
//                 text: "Cancel",
//                 press: function() {
//                     this._customerCodeDialog.close();
//                     this._currentCustomerInput = null;
//                 }.bind(this)
//             })
//         });

//         // Search field
//         var searchField = new sap.m.SearchField({
//             placeholder: "Search Customer Code or Name",
//             liveChange: function(oEvent) {
//                 var query = oEvent.getParameter("newValue");
//                 var binding = this._customerTable.getBinding("items");
                
//                 if (query) {
//                     var filters = [
//                         new Filter("KUNNR", FilterOperator.Contains, query),
//                         new Filter("NAME1", FilterOperator.Contains, query)
//                     ];
//                     binding.filter(new sap.ui.model.Filter(filters, false));
//                 } else {
//                     binding.filter([]);
//                 }
//             }.bind(this)
//         });
//         this._customerCodeDialog.addContent(searchField);

//         // Table with customer data
//         this._customerTable = new sap.m.Table({
//             mode: "SingleSelectMaster",
//             columns: [
//                 new sap.m.Column({
//                     header: new sap.m.Label({
//                         text: "Customer Code"
//                     })
//                 }),
//                 new sap.m.Column({
//                     header: new sap.m.Label({
//                         text: "Customer Name"
//                     })
//                 })
//             ]
//         });
//         this._customerCodeDialog.addContent(this._customerTable);
//         this.getView().addDependent(this._customerCodeDialog);
//     }
    
//     // Clear previous selections and search
//     this._customerTable.removeSelections();
//     this._customerCodeDialog.getContent()[0].setValue("");
    
//     // Fetch customer data
//     var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");
    
//     oModel.read("/CUSTOMERSet", {
//         success: function(oData) {
//             if (oData && oData.results && oData.results.length > 0) {
//                 var oCustomerModel = new sap.ui.model.json.JSONModel();
//                 oCustomerModel.setData({
//                     customers: oData.results
//                 });
                
//                 this._customerTable.setModel(oCustomerModel);
//                 this._customerTable.bindItems({
//                     path: "/customers",
//                     template: new sap.m.ColumnListItem({
//                         type: "Active",
//                         cells: [
//                             new sap.m.Text({
//                                 text: "{KUNNR}"
//                             }),
//                             new sap.m.Text({
//                                 text: "{NAME1}"
//                             })
//                         ]
//                     })
//                 });
                
//                 this._customerCodeDialog.open();
//             } else {
//                 sap.m.MessageToast.show("No customer data available");
//             }
//         }.bind(this),
//         error: function(oError) {
//             sap.m.MessageToast.show("Error fetching customer data");
//         }
//     });
// },
	onValueHelpRequestHsnCodewpo: function(oEvent) {
			var oView = this.getView();
			var oInput = oEvent.getSource();
			this.hsnInput = oInput.getId();

			if (!this._oHsnCodeDialog) {
				this._oHsnCodeDialog = new sap.m.Dialog({
					title: "Select HSN Code",
					contentWidth: "50%",
					content: [
						new sap.m.SearchField({
							placeholder: "Search HSN Code",
							liveChange: this.onSearchHsnCodewpo.bind(this)
						}),
						new sap.m.Table({
							id: "hsnTable",
							inset: true,
							columns: [
								new sap.m.Column({
									header: new sap.m.Text({
										text: "HSN Code"
									})
								}),
								new sap.m.Column({
									header: new sap.m.Text({
										text: "Description"
									})
								})
							]
						})
					],
					buttons: [
						new sap.m.Button({
							text: "Close",
							press: function() {
								this._oHsnCodeDialog.close();
							}.bind(this)
						})
					]
				});

				// Add the dialog as a dependent to the view
				oView.addDependent(this._oHsnCodeDialog);
			}
			this._oHsnCodeDialog.getContent()[0].setValue();
			// Fetch data from OData service and bind it to the table for Business Place
			var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");
			var oTable = this._oHsnCodeDialog.getContent()[1]; // Get the table from the dialog

			oModel.read("/HSNCODESet", {
				success: function(oData) {
					if (oData && oData.results && oData.results.length > 0) {
						var oJSONModel = new sap.ui.model.json.JSONModel();
						oJSONModel.setData({
							hcs: oData.results
						});

						oTable.setModel(oJSONModel);
						oTable.bindItems({
							path: "/hcs",
							template: new sap.m.ColumnListItem({
								type: "Active", // Make the row clickable
								cells: [
									new sap.m.Text({
										text: "{STEUC}"
									}),
									new sap.m.Text({
										text: "{TEXT1}"
									})
								]
							})
						});

						// Add selection event handler
						oTable.attachItemPress(function(oEvent) {
							var oSelectedItem = oEvent.getParameter("listItem");
							var oContext = oSelectedItem.getBindingContext();

							var sSelectedCode = oContext.getProperty("STEUC");

							// Update the Input field and the model directly
							if (oInput.getId().includes(this.hsnInput)) {
								oInput.setValue(sSelectedCode);
							}

							this._oHsnCodeDialog.close();
						}.bind(this));

						this._oHsnCodeDialog.open();
					} else {
						sap.m.MessageToast.show("No data available.");
					}
				}.bind(this),
				error: function(oError) {
					sap.m.MessageToast.show("Error fetching data from OData service.");
				}
			});
		},
		populateApproverDropdownsForRow: function(oRow) {
    var aCells = oRow.getCells();
    
    // Get Expense Approver dropdowns (indices: 13=Exp Approver1, 14=Exp Approver2, 15=Exp Approver3)
    var oExpApprover1 = aCells[13];
    var oExpApprover2 = aCells[14];
    var oExpApprover3 = aCells[15];
    
    // Populate with data from your OData service
    // APPROVER1Set
    this.getOwnerComponent().getModel().read("/APPROVER1Set", {
        success: function(oData) {
            if (oData && oData.results && oData.results.length > 0) {
                oData.results.forEach(function(approver) {
                    oExpApprover1.addItem(new Item({
                        key: approver.APPROVER_1,
                        text: approver.APPROVER_1
                    }));
                });
            }
        }.bind(this),
        error: function(oError) {
            console.error("Error fetching APPROVER1Set", oError);
        }
    });
    
    // APPROVER2Set
    this.getOwnerComponent().getModel().read("/APPROVER2Set", {
        success: function(oData) {
            if (oData && oData.results && oData.results.length > 0) {
                oData.results.forEach(function(approver) {
                    oExpApprover2.addItem(new Item({
                        key: approver.APPROVER_2,
                        text: approver.APPROVER_2
                    }));
                });
            }
        }.bind(this),
        error: function(oError) {
            console.error("Error fetching APPROVER2Set", oError);
        }
    });
    
    // APPROVER3Set (optional/not required)
    this.getOwnerComponent().getModel().read("/APPROVER3Set", {
        success: function(oData) {
            if (oData && oData.results && oData.results.length > 0) {
                oData.results.forEach(function(approver) {
                    oExpApprover3.addItem(new Item({
                        key: approver.APPROVER_3,
                        text: approver.APPROVER_3
                    }));
                });
            }
        }.bind(this),
        error: function(oError) {
            console.error("Error fetching APPROVER3Set", oError);
        }
    });
},
// Function to auto-populate approvers based on invoice value (like smartform)
populateApproversBasedOnInvoiceValue: function(oRow, invoiceValue, plant) {
    var aCells = oRow.getCells();
    var oExpApprover1 = aCells[13];
    var oExpApprover2 = aCells[14];
    var oExpApprover3 = aCells[15];
    
    // Clear existing items
    oExpApprover1.destroyItems();
    oExpApprover2.destroyItems();
    oExpApprover3.destroyItems();
    
    // Build filter similar to your smartform
    var afilter = [];
    if (invoiceValue > 0) {
        afilter.push(new Filter("InvVal", FilterOperator.EQ, invoiceValue));
    }
    if (plant) {
        afilter.push(new Filter("Werks", FilterOperator.EQ, plant));
    }
    
    // Fetch approvers based on filter (same logic as your fillApprover1 function)
    if (afilter.length > 0) {
        // APPROVER1Set
        this.getOwnerComponent().getModel().read("/APPROVER1Set", {
            filters: afilter,
            success: function(oData) {
                if (oData && oData.results && oData.results.length > 0) {
                    oData.results.forEach(function(approver) {
                        oExpApprover1.addItem(new Item({
                            key: approver.APPROVER_1,
                            text: approver.APPROVER_1
                        }));
                    });
                }
            }.bind(this)
        });
        
        // Similar for APPROVER2Set and APPROVER3Set
    }
},
onGLAccountChange: function(oEvent) {
    var oSource = oEvent.getSource();
    var oRow = oSource.getParent();
    var aCells = oRow.getCells();
    var sGLAccount = oEvent.getParameter("value");

    // Clear GL Name when GL Account is cleared
    if (!sGLAccount) {
        aCells[1].setValue("");
        return;
    }

    // Fetch GL Name from OData service
    var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");
    var afilters = [new Filter("SAKNR", FilterOperator.EQ, sGLAccount)];
    
    // If company code is available in Table 1, filter by it
    var oTable1 = this.byId("tblSalesTableWPo");
    if (oTable1 && oTable1.getItems().length > 0) {
        var firstRowCells = oTable1.getItems()[0].getCells();
        var companyCode = firstRowCells[1].getValue(); // Company Code is at index 1
        if (companyCode) {
            afilters.push(new Filter("BUKRS", FilterOperator.EQ, companyCode));
        }
    }
    
    oModel.read("/GLACCOUNTSet", {
        filters: afilters,
        success: function(oData) {
            if (oData && oData.results && oData.results.length > 0) {
                aCells[1].setValue(oData.results[0].TXT50); // GL Name
            } else {
                aCells[1].setValue("");
                MessageToast.show("GL Account not found");
            }
        }.bind(this),
        error: function(oError) {
            sap.m.MessageToast.show("Error fetching GL Account details");
        }
    });
},

// Sales GL Account change handler (auto-fills Sales GL Description)
onSalesGLAccountChange: function(oEvent) {
    var oSource = oEvent.getSource();
    var sGLAccount = oEvent.getParameter("value");
    
    if (!sGLAccount) {
        // If GL Account is cleared, clear the description
        this._updateSalesGLDescription(oSource, "");
        return;
    }
    
    // Fetch GL Description from backend
    this._fetchGLDescription(sGLAccount, function(sDescription) {
        this._updateSalesGLDescription(oSource, sDescription);
    }.bind(this));
},

// Helper function to update Sales GL Description field
_updateSalesGLDescription: function(oGLAccountInput, sDescription) {
    var oRow = oGLAccountInput.getParent();
    if (!oRow) return;
    
    var aCells = oRow.getCells();
    // Sales GL Description is at index 11 (0-based index)
    var oDescriptionField = aCells[11];
    
    if (oDescriptionField && oDescriptionField.setValue) {
        oDescriptionField.setValue(sDescription || "");
    }
},

// Fetch GL Description from OData service
_fetchGLDescription: function(sGLAccount, callback) {
    // Get Company Code from Table 1 if available
    var sCompanyCode = "";
    var oTable1 = this.byId("tblSalesTableWPo");
    
    if (oTable1 && oTable1.getItems().length > 0) {
        var oFirstRow = oTable1.getItems()[0];
        var aFirstRowCells = oFirstRow.getCells();
        sCompanyCode = aFirstRowCells[1].getValue(); // Company Code is at index 1
    }
    
    // Use current ccfilter if available
    if (!sCompanyCode && this.ccfilter) {
        sCompanyCode = this.ccfilter;
    }
    
    // Build filters
    var aFilters = [new Filter("SAKNR", FilterOperator.EQ, sGLAccount)];
    if (sCompanyCode) {
        aFilters.push(new Filter("BUKRS", FilterOperator.EQ, sCompanyCode));
    }
    
    // Call OData service
    var oModel = this.getOwnerComponent().getModel();
    oModel.read("/GLACCOUNTSet", {
        filters: aFilters,
        success: function(oData) {
            var sDescription = "";
            if (oData && oData.results && oData.results.length > 0) {
                sDescription = oData.results[0].TXT50 || "";
            }
            callback(sDescription);
        }.bind(this),
        error: function(oError) {
            console.error("Error fetching GL Description", oError);
            callback("");
        }
    });
},
onGLAccountManualChange: function(oEvent) {
    var oSource = oEvent.getSource();
    var sGLAccount = oEvent.getParameter("value");
    
    if (!sGLAccount) {
        // Clear GL Name if GL Account is cleared
        this._updateGLNameField(oSource, "");
        return;
    }
    
    // Fetch GL Description from backend
    this._fetchGLDescription(sGLAccount, function(sDescription) {
        this._updateGLNameField(oSource, sDescription);
    }.bind(this));
},

// Helper function to update GL Name field
_updateGLNameField: function(oGLAccountInput, sDescription) {
    var oRow = oGLAccountInput.getParent();
    if (!oRow) return;
    
    var aCells = oRow.getCells();
    var cellIndex = Array.from(aCells).indexOf(oGLAccountInput);
    
    // Main GL Account (Column 0)
    if (cellIndex === 0) {
        var oGLNameField = aCells[1];
        if (oGLNameField && oGLNameField.setValue) {
            oGLNameField.setValue(sDescription || "");
        }
    }
    // Sales GL Account (Column 10)
    else if (cellIndex === 10) {
        var oSalesGLDescField = aCells[11];
        if (oSalesGLDescField && oSalesGLDescField.setValue) {
            oSalesGLDescField.setValue(sDescription || "");
        }
    }
},

// ✅ Tax Code change handler (auto-fills GST %)
onTaxCodeChange: function(oEvent) {
    var oSource = oEvent.getSource();
    var sTaxCode = oEvent.getParameter("value");
    
    if (!sTaxCode) {
        return;
    }
    
    // Fetch Tax Code rate from OData service
    var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");
    var afilters = [new Filter("MWSKZ", FilterOperator.EQ, sTaxCode)];
    
    oModel.read("/Tax_codeSet", {
        filters: afilters,
        success: function(oData) {
            if (oData && oData.results && oData.results.length > 0) {
                var taxRate = oData.results[0].Rate || "0";
                
                // Update GST % field
                var oRow = oSource.getParent();
                var aCells = oRow.getCells();
                aCells[6].setValue(taxRate); // GST % is at index 6
                
                // Recalculate amounts
                this.onQuantityRateChange(oEvent);
            }
        }.bind(this),
        error: function(oError) {
            console.error("Error fetching Tax Code details", oError);
        }
    });
},


// onValueHelpRequestProfitCenter: function(oEvent) {
//     var oView = this.getView();
//     var oInput = oEvent.getSource();
    
//     // Get Company Code from Table 1
//     var oRow = oInput.getParent();
//     var oTable1 = this.byId("tblSalesTableWPo");
//     var companyCode = "";
    
//     if (oRow) {
//         var rowIndex = oRow.getParent().getItems().indexOf(oRow);
//         if (oTable1 && oTable1.getItems().length > rowIndex) {
//             var table1Row = oTable1.getItems()[rowIndex];
//             companyCode = table1Row.getCells()[1].getValue();
//         }
//     }
    
//     if (!companyCode && this.ccfilter) {
//         companyCode = this.ccfilter;
//     }
    
//     console.log("Company Code selected:", companyCode);
    
//     // Create Dialog
//     if (!this._profitCenterDialog) {
//         this._profitCenterTable = new sap.m.Table({
//             mode: "SingleSelectMaster",
//             growing: true,
//             growingThreshold: 50,
//             columns: [
//                 new sap.m.Column({
//                     header: new sap.m.Text({ text: "Profit Centre" })
//                 }),
//                 new sap.m.Column({
//                     header: new sap.m.Text({ text: "Description" })
//                 })
//             ]
//         });

//         var oSearchField = new sap.m.SearchField({
//             placeholder: "Search Profit Centre",
//             liveChange: function(oEvent) {
//                 var sQuery = oEvent.getParameter("newValue");
//                 var oBinding = this._profitCenterTable.getBinding("items");
                
//                 if (oBinding && sQuery) {
//                     var aFilters = [
//                         new Filter("Prctr", FilterOperator.Contains, sQuery),
//                         new Filter("Ltext", FilterOperator.Contains, sQuery)
//                     ];
//                     oBinding.filter(new Filter(aFilters, false));
//                 } else if (oBinding) {
//                     oBinding.filter([]);
//                 }
//             }.bind(this)
//         });

//         this._profitCenterDialog = new sap.m.Dialog({
//             title: "Select Profit Centre",
//             contentWidth: "60%",
//             contentHeight: "70%",
//             content: [oSearchField, this._profitCenterTable],
//             buttons: [
//                 new sap.m.Button({
//                     text: "Select",
//                     type: "Emphasized",
//                     press: function() {
//                         var oSelectedItem = this._profitCenterTable.getSelectedItem();
//                         if (oSelectedItem) {
//                             var aCells = oSelectedItem.getCells();
//                             oInput.setValue(aCells[0].getText());
//                             oInput.setTooltip(aCells[1].getText());
//                             MessageToast.show("Selected: " + aCells[0].getText());
//                         }
//                         this._profitCenterDialog.close();
//                     }.bind(this)
//                 }),
//                 new sap.m.Button({
//                     text: "Close",
//                     press: function() {
//                         this._profitCenterDialog.close();
//                     }.bind(this)
//                 })
//             ]
//         });

//         oView.addDependent(this._profitCenterDialog);
//     }
    
//     this._profitCenterTable.removeSelections();
    
//     // ✅ Call OData WITHOUT filter (client-side filtering will be done)
//     var oSalesModel = new sap.ui.model.odata.v2.ODataModel(
//         "/sap/opu/odata/sap/ZFI_SALES_INVOICE_SRV/",
//         { useBatch: false }
//     );
    
//     sap.ui.core.BusyIndicator.show(0);
    
//     // ✅ NO FILTER - fetch all records
//     oSalesModel.read("/ProfitcenterSet", {
//         success: function(oData) {
//             sap.ui.core.BusyIndicator.hide();
            
//             console.log("✓ Total Profit Centres fetched:", oData.results.length);
//             console.log("✓ First record:", oData.results[0]);
            
//             if (oData.results && oData.results.length > 0) {
//                 // ✅ Client-side filtering by Company Code (if available in data)
//                 var filteredData = oData.results;
                
//                 // Check what fields are available in first record
//                 var firstRecord = oData.results[0];
//                 console.log("Available fields:", Object.keys(firstRecord));
                
//                 // Try to filter if company code field exists
//                 if (companyCode && firstRecord.Bukrs) {
//                     filteredData = oData.results.filter(function(item) {
//                         return item.Bukrs === companyCode;
//                     });
//                     console.log("Filtered records:", filteredData.length);
//                 }
                
//                 var oJSONModel = new sap.ui.model.json.JSONModel({
//                     profitCentres: filteredData.length > 0 ? filteredData : oData.results
//                 });

//                 this._profitCenterTable.setModel(oJSONModel);
//                 this._profitCenterTable.bindItems({
//                     path: "/profitCentres",
//                     template: new sap.m.ColumnListItem({
//                         type: "Active",
//                         cells: [
//                             new sap.m.Text({ text: "{Prctr}" }),
//                             new sap.m.Text({ text: "{Ltext}" })
//                         ]
//                     })
//                 });

//                 this._profitCenterDialog.open();
                
//                 var msg = filteredData.length > 0 ? 
//                     filteredData.length + " Profit Centre(s) for " + companyCode :
//                     oData.results.length + " Profit Centre(s) (all)";
//                 MessageToast.show(msg);
//             } else {
//                 MessageToast.show("No Profit Centres found");
//             }
//         }.bind(this),

//         error: function(oError) {
//             sap.ui.core.BusyIndicator.hide();
//             console.error("✗ Error:", oError);
            
//             var sMsg = "Error fetching Profit Centres";
//             try {
//                 sMsg = JSON.parse(oError.responseText).error.message.value;
//             } catch (e) {
//                 sMsg = oError.message || "Unknown error";
//             }
//             MessageBox.error(sMsg);
//         }
//     });
// },

// ✅ Calculation function for Qty, Rate, GST%

// ✅ CORRECTED: Profit Centre F4 Help - WITHOUT filter, client-side filtering
// onValueHelpRequestProfitCenter: function(oEvent) {
//     var oView = this.getView();
//     var oInput = oEvent.getSource();
    
//     // Get Company Code from Table 1 (for reference, but won't use in filter)
//     var oRow = oInput.getParent();
//     var oTable1 = this.byId("tblSalesTableWPo");
//     var companyCode = "";
    
//     if (oRow) {
//         var rowIndex = oRow.getParent().getItems().indexOf(oRow);
//         if (oTable1 && oTable1.getItems().length > rowIndex) {
//             var table1Row = oTable1.getItems()[rowIndex];
//             companyCode = table1Row.getCells()[1].getValue();
//         }
//     }
    
//     // Fallback to ccfilter
//     if (!companyCode && this.ccfilter) {
//         companyCode = this.ccfilter;
//     }
    
//     console.log("Reference Company Code:", companyCode);
    
//     // Create Dialog if not exists
//     if (!this._profitCenterDialog) {
//         this._profitCenterTable = new sap.m.Table({
//             mode: "SingleSelectMaster",
//             growing: true,
//             growingThreshold: 50,
//             columns: [
//                 new sap.m.Column({
//                     header: new sap.m.Text({ text: "Profit Centre" })
//                 }),
//                 new sap.m.Column({
//                     header: new sap.m.Text({ text: "Description" })
//                 })
//             ]
//         });

//         var oSearchField = new sap.m.SearchField({
//             placeholder: "Search Profit Centre or Description",
//             liveChange: function(oEvent) {
//                 var sQuery = oEvent.getParameter("newValue");
//                 var oBinding = this._profitCenterTable.getBinding("items");
                
//                 if (oBinding && sQuery) {
//                     // ✅ Search in both Prctr and Ltext fields
//                     var aFilters = [
//                         new Filter("Prctr", FilterOperator.Contains, sQuery),
//                         new Filter("Ltext", FilterOperator.Contains, sQuery)
//                     ];
//                     oBinding.filter(new Filter(aFilters, false));
//                 } else if (oBinding) {
//                     oBinding.filter([]);
//                 }
//             }.bind(this)
//         });

//         this._profitCenterDialog = new sap.m.Dialog({
//             title: "Select Profit Centre",
//             contentWidth: "60%",
//             contentHeight: "70%",
//             content: [oSearchField, this._profitCenterTable],
//             buttons: [
//                 new sap.m.Button({
//                     text: "Select",
//                     type: "Emphasized",
//                     press: function() {
//                         var oSelectedItem = this._profitCenterTable.getSelectedItem();
//                         if (oSelectedItem) {
//                             var aCells = oSelectedItem.getCells();
//                             var profitCenter = aCells[0].getText();
//                             var description = aCells[1].getText();
                            
//                             oInput.setValue(profitCenter);
//                             oInput.setTooltip(description);
//                             MessageToast.show("Selected: " + profitCenter + " - " + description);
//                         } else {
//                             MessageToast.show("Please select a Profit Centre");
//                         }
//                         this._profitCenterDialog.close();
//                     }.bind(this)
//                 }),
//                 new sap.m.Button({
//                     text: "Close",
//                     press: function() {
//                         this._profitCenterDialog.close();
//                     }.bind(this)
//                 })
//             ]
//         });

//         oView.addDependent(this._profitCenterDialog);
//     }
    
//     // Clear previous selections
//     this._profitCenterTable.removeSelections();
    
//     // ✅ Use Sales Invoice OData Service
//     var oSalesModel = new sap.ui.model.odata.v2.ODataModel(
//         "/sap/opu/odata/sap/ZFI_SALES_INVOICE_SRV/",
//         { 
//             useBatch: false,
//             json: true
//         }
//     );
    
//     // Show busy indicator
//     sap.ui.core.BusyIndicator.show(0);
    
//     console.log("=== Fetching Profit Centres ===");
//     console.log("Service URL: /sap/opu/odata/sap/ZFI_SALES_INVOICE_SRV/ProfitcenterSet");
    
//     // ✅ NO FILTERS - Fetch all data
//     oSalesModel.read("/ProfitcenterSet", {
//         success: function(oData) {
//             sap.ui.core.BusyIndicator.hide();
            
//             console.log("✓ Profit Centre Response:", oData);
//             console.log("✓ Total Records:", oData.results ? oData.results.length : 0);
            
//             if (oData && oData.results && oData.results.length > 0) {
//                 console.log("✓ First Record:", oData.results[0]);
//                 console.log("✓ Available Fields:", Object.keys(oData.results[0]));
                
//                 // ✅ Optional: Client-side filtering by Company Code
//                 var filteredData = oData.results;
                
//                 // Check if Bukrs field exists in data
//                 var firstRecord = oData.results[0];
//                 if (companyCode && firstRecord.Bukrs) {
//                     filteredData = oData.results.filter(function(item) {
//                         return item.Bukrs === companyCode;
//                     });
//                     console.log("✓ Filtered by Company Code (" + companyCode + "):", filteredData.length);
//                 }
                
//                 // Use filtered data if available, otherwise all data
//                 var dataToShow = filteredData.length > 0 ? filteredData : oData.results;
                
//                 var oJSONModel = new sap.ui.model.json.JSONModel({
//                     profitCentres: dataToShow
//                 });

//                 this._profitCenterTable.setModel(oJSONModel);
//                 this._profitCenterTable.bindItems({
//                     path: "/profitCentres",
//                     template: new sap.m.ColumnListItem({
//                         type: "Active",
//                         cells: [
//                             new sap.m.Text({ 
//                                 text: "{Prctr}" 
//                             }),
//                             new sap.m.Text({ 
//                                 text: "{Ltext}" 
//                             })
//                         ]
//                     })
//                 });

//                 // ✅ Add item press event
//                 this._profitCenterTable.attachItemPress(function(oEvent) {
//                     var oSelectedItem = oEvent.getParameter("listItem");
//                     var oContext = oSelectedItem.getBindingContext();
                    
//                     var profitCenter = oContext.getProperty("Prctr");
//                     var description = oContext.getProperty("Ltext");
                    
//                     oInput.setValue(profitCenter);
//                     oInput.setTooltip(description);
                    
//                     MessageToast.show("Selected: " + profitCenter);
//                     this._profitCenterDialog.close();
//                 }.bind(this));

//                 this._profitCenterDialog.open();
                
//                 var msg = filteredData.length > 0 ? 
//                     filteredData.length + " Profit Centre(s) for " + companyCode :
//                     oData.results.length + " Profit Centre(s) loaded";
//                 MessageToast.show(msg);
                
//             } else {
//                 MessageBox.warning("No Profit Centres found in the system");
//             }
//         }.bind(this),

//         error: function(oError) {
//             sap.ui.core.BusyIndicator.hide();
//             console.error("✗ Error fetching Profit Centres:", oError);
//             console.error("✗ Error Response:", oError.responseText);
            
//             var sMsg = "Error loading Profit Centres";
//             try {
//                 var errorObj = JSON.parse(oError.responseText);
//                 sMsg = errorObj.error.message.value;
//                 console.error("✗ Error Message:", sMsg);
//             } catch (e) {
//                 sMsg = oError.message || "Unknown error occurred";
//             }
            
//             MessageBox.error(sMsg, {
//                 title: "Data Loading Failed",
//                 details: "Please check:\n1. Service URL is correct\n2. Entity 'ProfitcenterSet' exists\n3. You have permissions\n\nService: /sap/opu/odata/sap/ZFI_SALES_INVOICE_SRV/",
//                 actions: [MessageBox.Action.CLOSE]
//             });
//         }.bind(this)
//     });
// },
// onValueHelpRequestProfitCenter: function(oEvent) {
//     var oView = this.getView();
//     var oInput = oEvent.getSource();
    
//     // ✅ STEP 1: Get Sales Company Code from Table 1
//     var salesCompanyCode = "";
//     var oTable1 = this.byId("tblSalesTableWPo"); // Sales Table 1
    
//     if (oTable1 && oTable1.getItems().length > 0) {
//         // Get first row's company code (or current row if needed)
//         var oFirstRow = oTable1.getItems()[0];
//         var aFirstRowCells = oFirstRow.getCells();
//         salesCompanyCode = aFirstRowCells[1].getValue(); // Column 1 = Company Code
//     }
    
//     // ✅ STEP 2: Validate Company Code
//     if (!salesCompanyCode) {
//         MessageBox.warning("Please select Company Code in Table 1 first");
//         return;
//     }
    
//     console.log("=== PROFIT CENTRE DEBUG ===");
//     console.log("Sales Company Code:", salesCompanyCode);
    
//     // ✅ STEP 3: Create Dialog
//     if (!this._profitCenterDialog) {
//         this._profitCenterTable = new sap.m.Table({
//             mode: "SingleSelectMaster",
//             growing: true,
//             growingThreshold: 50,
//             columns: [
//                 new sap.m.Column({
//                     header: new sap.m.Text({ text: "Profit Centre" })
//                 }),
//                 new sap.m.Column({
//                     header: new sap.m.Text({ text: "Description" })
//                 })
//             ]
//         });

//         var oSearchField = new sap.m.SearchField({
//             placeholder: "Search Profit Centre or Description",
//             liveChange: function(oEvent) {
//                 var sQuery = oEvent.getParameter("newValue");
//                 var oBinding = this._profitCenterTable.getBinding("items");
                
//                 if (oBinding && sQuery) {
//                     var aFilters = [
//                         new Filter("Prctr", FilterOperator.Contains, sQuery),
//                         new Filter("Ltext", FilterOperator.Contains, sQuery)
//                     ];
//                     oBinding.filter(new Filter(aFilters, false));
//                 } else if (oBinding) {
//                     oBinding.filter([]);
//                 }
//             }.bind(this)
//         });

//         this._profitCenterDialog = new sap.m.Dialog({
//             title: "Select Profit Centre",
//             contentWidth: "60%",
//             contentHeight: "70%",
//             content: [oSearchField, this._profitCenterTable],
//             buttons: [
//                 new sap.m.Button({
//                     text: "Select",
//                     type: "Emphasized",
//                     press: function() {
//                         var oSelectedItem = this._profitCenterTable.getSelectedItem();
//                         if (oSelectedItem) {
//                             var aCells = oSelectedItem.getCells();
//                             var profitCenter = aCells[0].getText();
//                             var description = aCells[1].getText();
                            
//                             oInput.setValue(profitCenter);
//                             oInput.setTooltip(description);
//                             MessageToast.show("Selected: " + profitCenter);
//                         } else {
//                             MessageToast.show("Please select a Profit Centre");
//                         }
//                         this._profitCenterDialog.close();
//                     }.bind(this)
//                 }),
//                 new sap.m.Button({
//                     text: "Close",
//                     press: function() {
//                         this._profitCenterDialog.close();
//                     }.bind(this)
//                 })
//             ]
//         });

//         oView.addDependent(this._profitCenterDialog);
//     }
    
//     this._profitCenterTable.removeSelections();
    
//     // ✅ STEP 4: Call Sales Invoice Service with Company Code Filter
//     var oSalesModel = new sap.ui.model.odata.v2.ODataModel(
//         "/sap/opu/odata/sap/ZFI_SALES_INVOICE_SRV/",
//         { 
//             useBatch: false,
//             json: true
//         }
//     );
    
//     // ✅ CRITICAL: Filter by Sales Company Code
//     var aFilters = [new Filter("BUKRS", FilterOperator.EQ, salesCompanyCode)];
    
//     sap.ui.core.BusyIndicator.show(0);
    
//     console.log("Fetching Profit Centres with filter:", aFilters);
    
//     oSalesModel.read("/ProfitcenterSet", {
//         filters: aFilters,
//         success: function(oData) {
//             sap.ui.core.BusyIndicator.hide();
            
//             console.log("✓ Response received");
//             console.log("Total records:", oData.results ? oData.results.length : 0);
            
//             if (oData && oData.results && oData.results.length > 0) {
//                 console.log("✓ First record:", oData.results[0]);
//                 console.log("✓ Field names:", Object.keys(oData.results[0]));
                
//                 var oJSONModel = new sap.ui.model.json.JSONModel({
//                     profitCentres: oData.results
//                 });

//                 this._profitCenterTable.setModel(oJSONModel);
//                 this._profitCenterTable.bindItems({
//                     path: "/profitCentres",
//                     template: new sap.m.ColumnListItem({
//                         type: "Active",
//                         cells: [
//                             new sap.m.Text({ text: "{Prctr}" }),
//                             new sap.m.Text({ text: "{Ltext}" })
//                         ]
//                     })
//                 });
                
//                 // ✅ Add item press event
//                 this._profitCenterTable.attachItemPress(function(oEvent) {
//                     var oSelectedItem = oEvent.getParameter("listItem");
//                     var oContext = oSelectedItem.getBindingContext();
                    
//                     var profitCenter = oContext.getProperty("Prctr");
//                     var description = oContext.getProperty("Ltext");
                    
//                     oInput.setValue(profitCenter);
//                     oInput.setTooltip(description);
                    
//                     MessageToast.show("Selected: " + profitCenter);
//                     this._profitCenterDialog.close();
//                 }.bind(this));

//                 this._profitCenterDialog.open();
//                 MessageToast.show(oData.results.length + " Profit Centre(s) for " + salesCompanyCode);
                
//             } else {
//                 MessageBox.warning(
//                     "No Profit Centres found for Company Code: " + salesCompanyCode,
//                     {
//                         title: "No Data",
//                         actions: [MessageBox.Action.OK]
//                     }
//                 );
//             }
//         }.bind(this),

//         error: function(oError) {
//             sap.ui.core.BusyIndicator.hide();
//             console.error("✗ Error:", oError);
            
//             var sMsg = "Error loading Profit Centres";
//             try {
//                 sMsg = JSON.parse(oError.responseText).error.message.value;
//             } catch (e) {
//                 sMsg = oError.message || "Unknown error";
//             }
            
//             MessageBox.error(sMsg, {
//                 title: "Data Loading Failed",
//                 details: "Company Code: " + salesCompanyCode
//             });
//         }
//     });
// },
onValueHelpRequestProfitCenter: function(oEvent) {
    var oView = this.getView();
    var oInput = oEvent.getSource();
    
    // ✅ Get Company Code from EXPENSE SIDE (Table 1 nahi)
    var companyCode = this.byId("txtcompanywpo").getValue(); // Expense company code
    
    console.log("=== PROFIT CENTRE DEBUG ===");
    console.log("Company Code from Expense:", companyCode);
    
    if (!companyCode) {
        MessageBox.warning("Please select Company Code in Expense Details first");
        return;
    }
    
    // Create Dialog
    if (!this._profitCenterDialog) {
        this._profitCenterTable = new sap.m.Table({
            mode: "SingleSelectMaster",
            growing: true,
            growingThreshold: 50,
            columns: [
                new sap.m.Column({
                    header: new sap.m.Text({ text: "Profit Centre" })
                }),
                new sap.m.Column({
                    header: new sap.m.Text({ text: "Description" })
                })
            ]
        });

        var oSearchField = new sap.m.SearchField({
            placeholder: "Search Profit Centre or Description",
            liveChange: function(oEvent) {
                var sQuery = oEvent.getParameter("newValue");
                var oBinding = this._profitCenterTable.getBinding("items");
                
                if (oBinding && sQuery) {
                    // ✅ CORRECT field names
                    var aFilters = [
                        new Filter("PRCTR", FilterOperator.Contains, sQuery),
                        new Filter("KTEXT", FilterOperator.Contains, sQuery)
                    ];
                    oBinding.filter(new Filter(aFilters, false));
                } else if (oBinding) {
                    oBinding.filter([]);
                }
            }.bind(this)
        });

        this._profitCenterDialog = new sap.m.Dialog({
            title: "Select Profit Centre",
            contentWidth: "60%",
            contentHeight: "70%",
            content: [oSearchField, this._profitCenterTable],
            buttons: [
                new sap.m.Button({
                    text: "Select",
                    type: "Emphasized",
                    press: function() {
                        var oSelectedItem = this._profitCenterTable.getSelectedItem();
                        if (oSelectedItem) {
                            var aCells = oSelectedItem.getCells();
                            var profitCenter = aCells[0].getText();
                            var description = aCells[1].getText();
                            
                            oInput.setValue(profitCenter);
                            oInput.setTooltip(description);
                            MessageToast.show("Selected: " + profitCenter);
                        } else {
                            MessageToast.show("Please select a Profit Centre");
                        }
                        this._profitCenterDialog.close();
                    }.bind(this)
                }),
                new sap.m.Button({
                    text: "Close",
                    press: function() {
                        this._profitCenterDialog.close();
                    }.bind(this)
                })
            ]
        });

        oView.addDependent(this._profitCenterDialog);
    }
    
    this._profitCenterTable.removeSelections();
    
    // Call Sales Invoice Service
    var oSalesModel = new sap.ui.model.odata.v2.ODataModel(
        "/sap/opu/odata/sap/ZFI_SALES_INVOICE_SRV/",
        { 
            useBatch: false,
            json: true
        }
    );
    
    // ✅ Filter by Company Code
    var aFilters = [new Filter("BUKRS", FilterOperator.EQ, companyCode)];
    
    sap.ui.core.BusyIndicator.show(0);
    
    oSalesModel.read("/ProfitcenterSet", {
        filters: aFilters,
        success: function(oData) {
            sap.ui.core.BusyIndicator.hide();
            
            console.log("✓ Total records:", oData.results ? oData.results.length : 0);
            
            if (oData && oData.results && oData.results.length > 0) {
                console.log("✓ First record:", oData.results[0]);
                
                var oJSONModel = new sap.ui.model.json.JSONModel({
                    profitCentres: oData.results
                });

                this._profitCenterTable.setModel(oJSONModel);
                
                // ✅ CORRECT FIELD NAMES: PRCTR and KTEXT (not Prctr, Ltext)
                this._profitCenterTable.bindItems({
                    path: "/profitCentres",
                    template: new sap.m.ColumnListItem({
                        type: "Active",
                        cells: [
                            new sap.m.Text({ text: "{PRCTR}" }), // ✅ Capital letters
                            new sap.m.Text({ text: "{KTEXT}" })  // ✅ Capital letters
                        ]
                    })
                });
                
                // Item press event
                this._profitCenterTable.attachItemPress(function(oEvent) {
                    var oSelectedItem = oEvent.getParameter("listItem");
                    var oContext = oSelectedItem.getBindingContext();
                    
                    // ✅ Correct field names
                    var profitCenter = oContext.getProperty("PRCTR");
                    var description = oContext.getProperty("KTEXT");
                    
                    oInput.setValue(profitCenter);
                    oInput.setTooltip(description);
                    
                    MessageToast.show("Selected: " + profitCenter);
                    this._profitCenterDialog.close();
                }.bind(this));

                this._profitCenterDialog.open();
                MessageToast.show(oData.results.length + " Profit Centre(s) loaded");
                
            } else {
                MessageBox.warning("No Profit Centres found for Company Code: " + companyCode);
            }
        }.bind(this),

        error: function(oError) {
            sap.ui.core.BusyIndicator.hide();
            console.error("✗ Error:", oError);
            
            var sMsg = "Error loading Profit Centres";
            try {
                sMsg = JSON.parse(oError.responseText).error.message.value;
            } catch (e) {
                sMsg = oError.message || "Unknown error";
            }
            MessageBox.error(sMsg);
        }
    });
},
onQuantityRateChange: function(oEvent) {
    var oSource = oEvent.getSource();
    var oRow = oSource.getParent();
    var aCells = oRow.getCells();

    // Get values
    var fQty = parseFloat(aCells[3].getValue()) || 0; // Qty at index 3
    var fRate = parseFloat(aCells[5].getValue()) || 0; // Rate at index 5
    var fGST = parseFloat(aCells[6].getValue()) || 0; // GST % at index 6

    // Calculate Amount (Qty * Rate)
    var fAmount = fQty * fRate;

    // Calculate GST Amount
    var fGSTAmount = (fAmount * fGST) / 100;

    // Calculate Total Invoice Value
    var fTotalInvoiceValue = fAmount + fGSTAmount;

    // Update calculated fields
    aCells[7].setValue(fAmount.toFixed(2)); // Amount at index 7
    aCells[8].setValue(fGSTAmount.toFixed(2)); // Tax Amount at index 8
    aCells[9].setValue(fTotalInvoiceValue.toFixed(2)); // Total Invoice Value at index 9
},
onValueHelpRequestTaxCode: function(oEvent) {
    var oView = this.getView();
    var oInput = oEvent.getSource();
    this.oInput = oInput.getId();

    if (!this._oTaxCodeDialog) {
        this._oTaxCodeDialog = new sap.m.Dialog({
            title: "Select Tax Code",
            contentWidth: "50%",
            content: [
                new sap.m.SearchField({
                    placeholder: "Search Tax Code",
                    liveChange: this.onSearchtaxCodewpo.bind(this)
                }),
                new sap.m.Table({
                    id: "tcTable",
                    inset: true,
                    columns: [
                        new sap.m.Column({
                            header: new sap.m.Text({
                                text: "Tax Code"
                            })
                        }),
                        new sap.m.Column({
                            header: new sap.m.Text({
                                text: "Description"
                            })
                        }),
                        new sap.m.Column({
                            header: new sap.m.Text({
                                text: "Rate"
                            })
                        })
                    ]
                })
            ],
            buttons: [
                new sap.m.Button({
                    text: "Close",
                    press: function() {
                        this._oTaxCodeDialog.close();
                    }.bind(this)
                })
            ]
        });

        oView.addDependent(this._oTaxCodeDialog);
    }
    
    this._oTaxCodeDialog.getContent()[0].setValue();
    
    var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");
    var oTable = this._oTaxCodeDialog.getContent()[1];

    oModel.read("/Tax_codeSet", {
        success: function(oData) {
            if (oData && oData.results && oData.results.length > 0) {
                var otaxModel = new sap.ui.model.json.JSONModel();
                otaxModel.setData({
                    tcs: oData.results
                });
                oTable.setModel(otaxModel);

                oTable.bindItems({
                    path: "/tcs",
                    template: new sap.m.ColumnListItem({
                        type: "Active",
                        cells: [
                            new sap.m.Text({
                                text: "{MWSKZ}"
                            }),
                            new sap.m.Text({
                                text: "{TEXT1}"
                            }),
                            new sap.m.Text({
                                text: "{Rate}"
                            })
                        ]
                    })
                });

                oTable.attachItemPress(function(oEvent) {
                    var oSelectedItem = oEvent.getParameter("listItem");
                    var oContext = oSelectedItem.getBindingContext();
                    var tctbl = oEvent.getSource();
                    var sSelectedCode = oContext.getProperty("MWSKZ");
                    this.rate = oContext.getProperty("Rate");
                    
                    if (oInput.getId().includes(this.oInput)) {
                        oInput.setValue(sSelectedCode);

                        var totalRate = 0;
                        var items = tctbl.getItems();
                        items.forEach(function(oItem) {
                            if (oItem.getCells()[0].getText() === sSelectedCode) {
                                totalRate = totalRate + parseFloat(oItem.getCells()[2].getText());
                            }
                        }.bind(this));
                        
                        this.rate = totalRate;
                        
                        // ✅ For Table 2, set GST % field when Tax Code is selected
                        if (oInput.getParent) {
                            var oRow = oInput.getParent();
                            var aCells = oRow.getCells();
                            var gstCellIndex = 6; // GST % is at index 6 in Table 2
                            if (aCells[gstCellIndex]) {
                                aCells[gstCellIndex].setValue(this.rate);
                            }
                        }
                    }
                    
                    this._oTaxCodeDialog.close();
                }.bind(this));

                this._oTaxCodeDialog.open();
            } else {
                sap.m.MessageToast.show("No data available.");
            }
        }.bind(this),
        error: function(oError) {
            sap.m.MessageToast.show("Error fetching data from OData service.");
        }
    });
},
// ✅ Sales GL Account के लिए अलग F4 Help
// onValueHelpRequestSalesGL: function(oEvent) {
//     var oView = this.getView();
//     var oInput = oEvent.getSource();
    
//     // Create dialog specifically for Sales GL Accounts
//     if (!this._oSalesGlDialog) {
//         this._oSalesGlDialog = new sap.m.Dialog({
//             title: "Select Sales GL Account",
//             contentWidth: "50%",
//             content: [
//                 new sap.m.SearchField({
//                     placeholder: "Search Sales GL Account",
//                     liveChange: function(oEvent) {
//                         var query = oEvent.getParameter("newValue");
//                         var binding = this._salesGlTable.getBinding("items");
                        
//                         if (query) {
//                             var filters = [
//                                 new Filter("SAKNR", FilterOperator.Contains, query),
//                                 new Filter("TXT50", FilterOperator.Contains, query)
//                             ];
//                             binding.filter(new sap.ui.model.Filter(filters, false));
//                         } else {
//                             binding.filter([]);
//                         }
//                     }.bind(this)
//                 }),
//                 new sap.m.Table({
//                     id: "salesGlTable",
//                     inset: true,
//                     columns: [
//                         new sap.m.Column({
//                             header: new sap.m.Text({
//                                 text: "Sales GL Account"
//                             })
//                         }),
//                         new sap.m.Column({
//                             header: new sap.m.Text({
//                                 text: "Sales GL Description"
//                             })
//                         })
//                     ]
//                 })
//             ],
//             buttons: [
//                 new sap.m.Button({
//                     text: "Close",
//                     press: function() {
//                         this._oSalesGlDialog.close();
//                     }.bind(this)
//                 })
//             ]
//         });

//         oView.addDependent(this._oSalesGlDialog);
//     }
    
//     this._oSalesGlDialog.getContent()[0].setValue();
//     var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");

//     var oTable = this._oSalesGlDialog.getContent()[1];
    
//     // ✅ Sales GL Accounts के लिए अलग OData Service या filter
//     // यदि आपके पास अलग entity है Sales GL के लिए
//     var sEntitySet = "/SALES_GLACCOUNTSet"; // यह आपका actual entity होगा
//     // यदि नहीं है, तो same entity में filter लगाएं
//     var afilters = [new Filter("BUKRS", FilterOperator.EQ, this.ccfilter)];
    
//     // ✅ यदि Sales GL Accounts अलग होते हैं, तो specific filter लगाएं
//     // उदाहरण: Sales GL Accounts 3xxxx, 4xxxx series में होते हैं
//     afilters.push(new Filter("SAKNR", FilterOperator.Contains, "3"));
//     afilters.push(new Filter("SAKNR", FilterOperator.Contains, "4"));
    
//     oModel.read("/GLACCOUNTSet", { // या आपका Sales GL entity
//         filters: afilters,
//         success: function(oData) {
//             if (oData && oData.results && oData.results.length > 0) {
//                 var oJSONModel = new sap.ui.model.json.JSONModel();
//                 oJSONModel.setData({
//                     salesGlAccounts: oData.results
//                 });

//                 oTable.setModel(oJSONModel);
//                 oTable.bindItems({
//                     path: "/salesGlAccounts",
//                     template: new sap.m.ColumnListItem({
//                         type: "Active",
//                         cells: [
//                             new sap.m.Text({
//                                 text: "{SAKNR}"
//                             }),
//                             new sap.m.Text({
//                                 text: "{TXT50}"
//                             })
//                         ]
//                     })
//                 });

//                 // Selection handler
//                 oTable.attachItemPress(function(oEvent) {
//                     var oSelectedItem = oEvent.getParameter("listItem");
//                     var oContext = oSelectedItem.getBindingContext();

//                     var sSelectedCode = oContext.getProperty("SAKNR");
//                     var sSelectedDesc = oContext.getProperty("TXT50");
                    
//                     // Set Sales GL Account value
//                     oInput.setValue(sSelectedCode);
                    
//                     // Auto-fill Sales GL Description
//                     var oRow = oInput.getParent();
//                     if (oRow) {
//                         var aCells = oRow.getCells();
//                         var oSalesGLDescField = aCells[11]; // Column 11
//                         if (oSalesGLDescField && oSalesGLDescField.setValue) {
//                             oSalesGLDescField.setValue(sSelectedDesc || "");
//                         }
//                     }
                    
//                     this._oSalesGlDialog.close();
//                 }.bind(this));

//                 this._oSalesGlDialog.open();
//             } else {
//                 sap.m.MessageToast.show("No Sales GL Accounts available.");
//             }
//         }.bind(this),
//         error: function(oError) {
//             sap.m.MessageToast.show("Error fetching Sales GL Accounts.");
//         }
//     });
// },
// Sales GL Account manual entry के लिए
// ✅ NEW: Sales GL Account के लिए अलग F4 Help (Sales Company Code से filter)
// onValueHelpRequestSalesGL: function(oEvent) {
//     var oView = this.getView();
//     var oInput = oEvent.getSource();
    
//     // 🔍 Sales Table से Company Code लें
//     var salesCompanyCode = this._getCurrentSalesCompanyCode();
    
//     if (!this._oSalesGlDialog) {
//         this._oSalesGlDialog = new sap.m.Dialog({
//             title: "Select Sales GL Account",
//             contentWidth: "50%",
//             content: [
//                 new sap.m.SearchField({
//                     placeholder: "Search Sales GL Account",
//                     liveChange: function(oEvent) {
//                         var query = oEvent.getParameter("newValue");
//                         var binding = this._salesGlTable.getBinding("items");
                        
//                         if (query) {
//                             var filters = [
//                                 new Filter("SAKNR", FilterOperator.Contains, query),
//                                 new Filter("TXT50", FilterOperator.Contains, query)
//                             ];
//                             binding.filter(new sap.ui.model.Filter(filters, false));
//                         } else {
//                             binding.filter([]);
//                         }
//                     }.bind(this)
//                 }),
//                 new sap.m.Table({
//                     id: "salesGlTable",
//                     inset: true,
//                     columns: [
//                         new sap.m.Column({
//                             header: new sap.m.Text({
//                                 text: "Sales GL Account"
//                             })
//                         }),
//                         new sap.m.Column({
//                             header: new sap.m.Text({
//                                 text: "Sales GL Description"
//                             })
//                         })
//                     ]
//                 })
//             ],
//             buttons: [
//                 new sap.m.Button({
//                     text: "Close",
//                     press: function() {
//                         this._oSalesGlDialog.close();
//                     }.bind(this)
//                 })
//             ]
//         });

//         oView.addDependent(this._oSalesGlDialog);
//     }
    
//     this._oSalesGlDialog.getContent()[0].setValue("");
//     var oModel = new sap.ui.model.odata.v2.ODataModel("/sap/opu/odata/sap/ZMM_INCOMING_INVOICE_SRV/");
//     var oTable = this._oSalesGlDialog.getContent()[1];
    
//     // ✅ **Step 1: Sales Company Code से filter**
//     var afilters = [];
//     if (salesCompanyCode) {
//         afilters.push(new Filter("BUKRS", FilterOperator.EQ, salesCompanyCode));
//     } else {
//         // Fallback: expense company code
//         afilters.push(new Filter("BUKRS", FilterOperator.EQ, this.ccfilter));
//     }
    
//     // ✅ **Step 2: Sales GL Accounts की identification (Sales side GLs)**
//     // यह आपके system के हिसाब से adjust करें
//     // उदाहरण: Sales GLs 5xxxx, 6xxxx series में होते हैं
//     afilters.push(new Filter("SAKNR", FilterOperator.Between, "50000", "69999"));
    
//     oModel.read("/GLACCOUNTSet", {
//         filters: afilters,
//         success: function(oData) {
//             if (oData && oData.results && oData.results.length > 0) {
//                 var oJSONModel = new sap.ui.model.json.JSONModel();
//                 oJSONModel.setData({
//                     salesGlAccounts: oData.results
//                 });

//                 oTable.setModel(oJSONModel);
//                 oTable.bindItems({
//                     path: "/salesGlAccounts",
//                     template: new sap.m.ColumnListItem({
//                         type: "Active",
//                         cells: [
//                             new sap.m.Text({
//                                 text: "{SAKNR}"
//                             }),
//                             new sap.m.Text({
//                                 text: "{TXT50}"
//                             })
//                         ]
//                     })
//                 });

//                 // Selection handler
//                 oTable.attachItemPress(function(oEvent) {
//                     var oSelectedItem = oEvent.getParameter("listItem");
//                     var oContext = oSelectedItem.getBindingContext();

//                     var sSelectedCode = oContext.getProperty("SAKNR");
//                     var sSelectedDesc = oContext.getProperty("TXT50");
                    
//                     // ✅ Sales GL Account value सेट करें
//                     oInput.setValue(sSelectedCode);
                    
//                     // ✅ Auto-fill Sales GL Description
//                     var oRow = oInput.getParent();
//                     if (oRow) {
//                         var aCells = oRow.getCells();
//                         var oSalesGLDescField = aCells[11]; // Column 11 (Sales GL Description)
//                         if (oSalesGLDescField && oSalesGLDescField.setValue) {
//                             oSalesGLDescField.setValue(sSelectedDesc || "");
//                         }
//                     }
                    
//                     this._oSalesGlDialog.close();
//                 }.bind(this));

//                 this._oSalesGlDialog.open();
//             } else {
//                 sap.m.MessageToast.show("No Sales GL Accounts available for Company Code: " + salesCompanyCode);
//             }
//         }.bind(this),
//         error: function(oError) {
//             sap.m.MessageToast.show("Error fetching Sales GL Accounts.");
//         }
//     });
// },
onValueHelpRequestSalesGL: function(oEvent) {
    var oView = this.getView();
    var oInput = oEvent.getSource();
    
    // Get Sales Company Code from Table 1
    var salesCompanyCode = this._getCurrentSalesCompanyCode();
    
    // Create dialog if it doesn't exist
    if (!this._oSalesGlDialog) {
        this._oSalesGlDialog = new sap.m.Dialog({
            title: "Select Sales GL Account",
            contentWidth: "60%",
            content: [
                new sap.m.SearchField({
                    placeholder: "Search Sales GL Account or Description",
                    liveChange: function(oEvent) {
                        var query = oEvent.getParameter("newValue");
                        var oTable = this._oSalesGlDialog.getContent()[1];
                        var binding = oTable.getBinding("items");
                        
                        if (binding && query) {
                            var filters = [
                                new Filter("SAKNR", FilterOperator.Contains, query),
                                new Filter("TXT50", FilterOperator.Contains, query)
                            ];
                            binding.filter(new sap.ui.model.Filter(filters, false));
                        } else if (binding) {
                            binding.filter([]);
                        }
                    }.bind(this)
                }),
                new sap.m.Table({
                    inset: true,
                    mode: "SingleSelectMaster",
                    columns: [
                        new sap.m.Column({
                            header: new sap.m.Text({
                                text: "Sales GL Account"
                            })
                        }),
                        new sap.m.Column({
                            header: new sap.m.Text({
                                text: "Sales GL Description"
                            })
                        })
                    ]
                })
            ],
            buttons: [
                new sap.m.Button({
                    text: "Select",
                    type: "Emphasized",
                    press: function() {
                        var oTable = this._oSalesGlDialog.getContent()[1];
                        var selectedItems = oTable.getSelectedItems();
                        
                        if (selectedItems.length > 0) {
                            var sSelectedCode = selectedItems[0].getCells()[0].getText();
                            var sSelectedDesc = selectedItems[0].getCells()[1].getText();
                            
                            oInput.setValue(sSelectedCode);
                            
                            // Auto-fill Sales GL Description
                            var oRow = oInput.getParent();
                            if (oRow) {
                                var aCells = oRow.getCells();
                                var oSalesGLDescField = aCells[11];
                                if (oSalesGLDescField && oSalesGLDescField.setValue) {
                                    oSalesGLDescField.setValue(sSelectedDesc || "");
                                }
                            }
                            
                            MessageToast.show("Sales GL Account selected: " + sSelectedCode);
                        }
                        this._oSalesGlDialog.close();
                    }.bind(this)
                }),
                new sap.m.Button({
                    text: "Close",
                    press: function() {
                        this._oSalesGlDialog.close();
                    }.bind(this)
                })
            ]
        });

        oView.addDependent(this._oSalesGlDialog);
    }
    
    // Clear search and selections
    this._oSalesGlDialog.getContent()[0].setValue("");
    var oTable = this._oSalesGlDialog.getContent()[1];
    if (oTable && oTable.removeSelections) {
        oTable.removeSelections();
    }
    
    var oModel = this.getOwnerComponent().getModel();
    
    // Build filters - Start with Company Code only
    var afilters = [];
    if (salesCompanyCode) {
        afilters.push(new Filter("BUKRS", FilterOperator.EQ, salesCompanyCode));
        console.log("Using Sales Company Code:", salesCompanyCode);
    } else if (this.ccfilter) {
        afilters.push(new Filter("BUKRS", FilterOperator.EQ, this.ccfilter));
        console.log("Using Expense Company Code:", this.ccfilter);
    }
    
    // Show busy indicator
    sap.ui.core.BusyIndicator.show(0);
    
    console.log("=== Fetching Sales GL Accounts ===");
    console.log("Filters:", afilters);
    
    oModel.read("/GLACCOUNTSet", {
        filters: afilters,
        success: function(oData) {
            sap.ui.core.BusyIndicator.hide();
            
            console.log("✓ Sales GL Response:", oData);
            console.log("✓ Total records:", oData.results ? oData.results.length : 0);
            
            if (oData && oData.results && oData.results.length > 0) {
                var oJSONModel = new sap.ui.model.json.JSONModel();
                oJSONModel.setData({
                    salesGlAccounts: oData.results
                });

                oTable.setModel(oJSONModel);
                oTable.bindItems({
                    path: "/salesGlAccounts",
                    template: new sap.m.ColumnListItem({
                        type: "Active",
                        cells: [
                            new sap.m.Text({
                                text: "{SAKNR}"
                            }),
                            new sap.m.Text({
                                text: "{TXT50}"
                            })
                        ]
                    })
                });

                // Add item press event
                oTable.attachItemPress(function(oEvent) {
                    var oSelectedItem = oEvent.getParameter("listItem");
                    var oContext = oSelectedItem.getBindingContext();

                    var sSelectedCode = oContext.getProperty("SAKNR");
                    var sSelectedDesc = oContext.getProperty("TXT50");
                    
                    oInput.setValue(sSelectedCode);
                    
                    // Auto-fill Sales GL Description
                    var oRow = oInput.getParent();
                    if (oRow) {
                        var aCells = oRow.getCells();
                        var oSalesGLDescField = aCells[11];
                        if (oSalesGLDescField && oSalesGLDescField.setValue) {
                            oSalesGLDescField.setValue(sSelectedDesc || "");
                        }
                    }
                    
                    this._oSalesGlDialog.close();
                }.bind(this));

                this._oSalesGlDialog.open();
                MessageToast.show(oData.results.length + " GL Accounts loaded");
            } else {
                sap.m.MessageToast.show("No GL Accounts found for Company Code: " + (salesCompanyCode || this.ccfilter));
            }
        }.bind(this),
        error: function(oError) {
            sap.ui.core.BusyIndicator.hide();
            console.error("✗ Error fetching GL Accounts:", oError);
            var errMsg = "Error fetching Sales GL Accounts";
            try {
                errMsg = JSON.parse(oError.responseText).error.message.value;
            } catch (e) {
                errMsg = oError.message || "Unknown error";
            }
            sap.m.MessageBox.error(errMsg);
        }.bind(this)
    });
},
onSalesGLAccountManualChange: function(oEvent) {
    var oSource = oEvent.getSource();
    var sGLAccount = oEvent.getParameter("value");
    
    if (!sGLAccount) {
        // Clear Sales GL Description
        this._updateSalesGLDescriptionField(oSource, "");
        return;
    }
    
    // ✅ Sales GL के लिए अलग OData call
    this._fetchSalesGLDescription(sGLAccount, function(sDescription) {
        this._updateSalesGLDescriptionField(oSource, sDescription);
    }.bind(this));
},
// Fetch Sales GL Description
_fetchSalesGLDescription: function(sGLAccount, callback) {
    var sCompanyCode = "";
    var oTable1 = this.byId("tblSalesTableWPo");
    
    if (oTable1 && oTable1.getItems().length > 0) {
        var oFirstRow = oTable1.getItems()[0];
        var aFirstRowCells = oFirstRow.getCells();
        sCompanyCode = aFirstRowCells[1].getValue();
    }
    
    if (!sCompanyCode && this.ccfilter) {
        sCompanyCode = this.ccfilter;
    }
    
    // ✅ Sales GL के लिए अलग filters
    var aFilters = [
        new Filter("SAKNR", FilterOperator.EQ, sGLAccount),
        // Sales GL Accounts की identification
        new Filter("SAKNR", FilterOperator.Contains, "3")
    ];
    
    if (sCompanyCode) {
        aFilters.push(new Filter("BUKRS", FilterOperator.EQ, sCompanyCode));
    }
    
    var oModel = this.getOwnerComponent().getModel();
    oModel.read("/GLACCOUNTSet", {
        filters: aFilters,
        success: function(oData) {
            var sDescription = "";
            if (oData && oData.results && oData.results.length > 0) {
                sDescription = oData.results[0].TXT50 || "";
            } else {
                // यदि 3xxxx series में नहीं मिला, तो 4xxxx series में खोजें
                aFilters[1] = new Filter("SAKNR", FilterOperator.Contains, "4");
                oModel.read("/GLACCOUNTSet", {
                    filters: aFilters,
                    success: function(oData2) {
                        if (oData2 && oData2.results && oData2.results.length > 0) {
                            sDescription = oData2.results[0].TXT50 || "";
                        }
                        callback(sDescription);
                    }
                });
                return;
            }
            callback(sDescription);
        }.bind(this),
        error: function(oError) {
            console.error("Error fetching Sales GL Description", oError);
            callback("");
        }
    });
},
_updateSalesGLDescriptionField: function(oGLAccountInput, sDescription) {
    var oRow = oGLAccountInput.getParent();
    if (!oRow) return;
    
    var aCells = oRow.getCells();
    var oSalesGLDescField = aCells[11]; // Column 11
    
    if (oSalesGLDescField && oSalesGLDescField.setValue) {
        oSalesGLDescField.setValue(sDescription || "");
    }
},
// Sales Table में Company Code change होने पर GL data refresh करने के लिए
_onCompanyCodeChangeInSalesTable: function(oEvent) {
    var oInput = oEvent.getSource();
    var newCompanyCode = oEvent.getParameter("value");
    
    // यहाँ आप existing GL Account dropdowns को refresh कर सकते हैं
    MessageToast.show("Sales Company Code changed to: " + newCompanyCode);
    
    // यदि GL Account dialog खुला है, तो close करें
    if (this._oGlDialog && this._oGlDialog.isOpen()) {
        this._oGlDialog.close();
    }
    if (this._oSalesGlDialog && this._oSalesGlDialog.isOpen()) {
        this._oSalesGlDialog.close();
    }
},
// ✅ STEP 1: Add this function for Sales Initiator F4 Help

onValueHelpInitiator: function(oEvent) {
    var oInput = oEvent.getSource();
    this._currentInitiatorInput = oInput;
    
    if (!this._initiatorDialog) {
        this._initiatorDialog = new sap.m.Dialog({
            title: "Select Sales Initiator",
            contentWidth: "50%",
            beginButton: new sap.m.Button({
                text: "Select",
                press: function() {
                    var selectedItems = this._initiatorTable.getSelectedItems();
                    if (selectedItems.length > 0) {
                        var userId = selectedItems[0].getCells()[0].getText();
                        var userName = selectedItems[0].getCells()[1].getText();
                        
                        this._currentInitiatorInput.setValue(userId);
                        this._currentInitiatorInput.setTooltip(userName);
                        MessageToast.show("Initiator selected: " + userId);
                    }
                    this._initiatorDialog.close();
                    this._currentInitiatorInput = null;
                }.bind(this)
            }),
            endButton: new sap.m.Button({
                text: "Cancel",
                press: function() {
                    this._initiatorDialog.close();
                    this._currentInitiatorInput = null;
                }.bind(this)
            })
        });

        // Search field
        var searchField = new sap.m.SearchField({
            placeholder: "Search User ID or Name",
            liveChange: function(oEvent) {
                var query = oEvent.getParameter("newValue");
                var binding = this._initiatorTable.getBinding("items");
                
                if (query) {
                    // ✅ CHANGED: Use correct field names
                    var filters = [
                        new Filter("BNAME", FilterOperator.Contains, query),
                        new Filter("NAME_TEXT", FilterOperator.Contains, query)
                    ];
                    binding.filter(new sap.ui.model.Filter(filters, false));
                } else {
                    binding.filter([]);
                }
            }.bind(this)
        });
        this._initiatorDialog.addContent(searchField);

        // Table with user data
        this._initiatorTable = new sap.m.Table({
            mode: "SingleSelectMaster",
            columns: [
                new sap.m.Column({
                    header: new sap.m.Label({
                        text: "User ID"
                    })
                }),
                new sap.m.Column({
                    header: new sap.m.Label({
                        text: "User Name"
                    })
                })
            ]
        });
        this._initiatorDialog.addContent(this._initiatorTable);
        this.getView().addDependent(this._initiatorDialog);
    }
    
    this._initiatorTable.removeSelections();
    this._initiatorDialog.getContent()[0].setValue("");
    this._initiatorDialog.open();
    
    var oSalesModel = new sap.ui.model.odata.v2.ODataModel(
        "/sap/opu/odata/sap/ZFI_SALES_INVOICE_SRV/",
        {
            useBatch: false
        }
    );
    
    sap.ui.core.BusyIndicator.show(0);
    
    oSalesModel.read("/UserSet", {
        success: function(oData) {
            sap.ui.core.BusyIndicator.hide();
            
            if (oData && oData.results && oData.results.length > 0) {
                var oUserModel = new sap.ui.model.json.JSONModel();
                oUserModel.setData({
                    users: oData.results
                });
                
                this._initiatorTable.setModel(oUserModel);
                this._initiatorTable.bindItems({
                    path: "/users",
                    template: new sap.m.ColumnListItem({
                        type: "Active",
                        cells: [
                            // ✅ CHANGED: BNAME instead of Userid
                            new sap.m.Text({
                                text: "{BNAME}"
                            }),
                            // ✅ CHANGED: NAME_TEXT instead of Username
                            new sap.m.Text({
                                text: "{NAME_TEXT}"
                            })
                        ]
                    })
                });
                
                // Add item press event
                this._initiatorTable.attachItemPress(function(oEvent) {
                    var oSelectedItem = oEvent.getParameter("listItem");
                    var oContext = oSelectedItem.getBindingContext();
                    
                    // ✅ CHANGED: Use correct field names
                    var sUserId = oContext.getProperty("BNAME");
                    var sUserName = oContext.getProperty("NAME_TEXT");
                    
                    this._currentInitiatorInput.setValue(sUserId);
                    this._currentInitiatorInput.setTooltip(sUserName);
                    
                    MessageToast.show("Initiator selected: " + sUserId);
                    this._initiatorDialog.close();
                    this._currentInitiatorInput = null;
                }.bind(this));
                
                MessageToast.show(oData.results.length + " users loaded");
            } else {
                MessageBox.warning("No users found");
            }
        }.bind(this),
        error: function(oError) {
            sap.ui.core.BusyIndicator.hide();
            var errMsg = "Error loading users";
            try {
                errMsg = JSON.parse(oError.responseText).error.message.value;
            } catch (e) {
                errMsg = oError.message || "Unknown error";
            }
            MessageBox.error(errMsg);
        }.bind(this)
    });
}

		});
	}
);