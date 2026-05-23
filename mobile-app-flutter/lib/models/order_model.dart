class OrderedMedicine {
  final String medicineName;
  final int quantity;
  final num price;

  OrderedMedicine({
    required this.medicineName,
    required this.quantity,
    required this.price,
  });

  factory OrderedMedicine.fromJson(Map<String, dynamic> json) {
    return OrderedMedicine(
      medicineName: json['medicineName'] ?? '',
      quantity: json['quantity'] is int ? json['quantity'] : int.tryParse(json['quantity']?.toString() ?? '1') ?? 1,
      price: json['price'] is num ? json['price'] : num.tryParse(json['price']?.toString() ?? '0') ?? 0,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'medicineName': medicineName,
      'quantity': quantity,
      'price': price,
    };
  }
}

class Order {
  final String id;
  final String orderId;
  final String ownerId;
  final String petId;
  final String? prescriptionId;
  final List<OrderedMedicine> medicines;
  final num totalPrice;
  final String paymentMethod;
  final String paymentStatus;
  final String deliveryStatus;
  final String orderDate;

  Order({
    required this.id,
    required this.orderId,
    required this.ownerId,
    required this.petId,
    this.prescriptionId,
    required this.medicines,
    required this.totalPrice,
    required this.paymentMethod,
    required this.paymentStatus,
    required this.deliveryStatus,
    required this.orderDate,
  });

  factory Order.fromJson(Map<String, dynamic> json) {
    return Order(
      id: json['_id'] ?? '',
      orderId: json['orderId'] ?? '',
      ownerId: json['ownerId'] ?? '',
      petId: json['petId'] ?? '',
      prescriptionId: json['prescriptionId'],
      medicines: (json['medicines'] as List<dynamic>?)?.map((m) => OrderedMedicine.fromJson(m)).toList() ?? [],
      totalPrice: json['totalPrice'] is num ? json['totalPrice'] : num.tryParse(json['totalPrice']?.toString() ?? '0') ?? 0,
      paymentMethod: json['paymentMethod'] ?? 'Cash On Delivery',
      paymentStatus: json['paymentStatus'] ?? 'Pending',
      deliveryStatus: json['deliveryStatus'] ?? 'Processing',
      orderDate: json['orderDate'] ?? '',
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'ownerId': ownerId,
      'petId': petId,
      if (prescriptionId != null) 'prescriptionId': prescriptionId,
      'medicines': medicines.map((m) => m.toJson()).toList(),
      'totalPrice': totalPrice,
      'paymentMethod': paymentMethod,
      'paymentStatus': paymentStatus,
      'deliveryStatus': deliveryStatus,
    };
  }
}
