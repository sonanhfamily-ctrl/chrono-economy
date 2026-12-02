'use strict';
window.CERegions=(()=>{
  const terrain={
    metro:{name:'Đô thị ven sông',accent:'#94ddd9',land:'#b1d19c',grass:'#527d6d',water:'#2c7295',facade:'#3c6683'},
    port:{name:'Cảng và duyên hải',accent:'#91dbfa',land:'#bed4ba',grass:'#648f85',water:'#237c9f',facade:'#335e79'},
    hills:{name:'Thung lũng và núi',accent:'#bde2aa',land:'#abc589',grass:'#56754d',water:'#508491',facade:'#7d624e'},
    works:{name:'Cụm sản xuất',accent:'#f4cc99',land:'#bbc29d',grass:'#697b60',water:'#427580',facade:'#626c84'},
    plateau:{name:'Vườn và cao nguyên',accent:'#f4c7a8',land:'#cad39a',grass:'#718654',water:'#368397',facade:'#895e4b'},
    delta:{name:'Sông và đồng bằng',accent:'#abe3b8',land:'#c4d9a0',grass:'#6b914d',water:'#498674',facade:'#546e65'}
  };

  // Stories, sites and choices are fictional game content keyed to the existing region codes.
  const entries={
    hanoi:['metro','Góc sinh hoạt ở công viên',['Quảng trường','Chợ','Công viên'],'Điều phối viên',
      'Cư dân muốn có một chỗ sinh hoạt chung ở công viên. Điều phối viên nhờ bạn trao đổi với nhóm tiểu thương về cách bố trí.',
      ['Một góc đọc sách','Khu trao đổi sách'],['Ghế nghỉ và kệ sách được đặt ở góc yên tĩnh của công viên.','Quầy đổi sách mở cạnh lối chính để các nhóm dễ gặp nhau.']],
    haiphong:['port','Ca giao hàng tại bến',['Sân điều phối','Bến nhận hàng','Kho cộng đồng'],'Điều phối viên bến',
      'Xe chở hàng và người đi bộ gặp nhau ở lối vào kho. Tổ bến muốn thử một cách phân luồng trước ca tiếp theo.',
      ['Làn đi bộ riêng','Ca nhận hàng theo nhóm'],['Lối đi bộ được đánh dấu dọc hàng rào kho.','Các nhóm giao hàng dùng giờ hẹn chung và có người hướng dẫn tại cổng.']],
    quangninh:['port','Điểm nghỉ bên vịnh',['Nhà đón khách','Bến đỗ','Lối dạo ven nước'],'Tổ đón khách',
      'Một đoạn lối dạo thường đông vào giờ tàu đến. Tổ đón khách nhờ bạn bố trí một điểm nghỉ và hướng dẫn.',
      ['Ghế nghỉ ngắm nước','Quầy hướng dẫn chung'],['Ghế được tập trung vào đoạn lối dạo rộng và thoáng.','Quầy hướng dẫn giúp các nhóm hẹn nhau trước khi xuống bến.']],
    bacninh:['works','Buổi học ở xưởng điện tử',['Cổng xưởng','Bàn kỹ thuật','Phòng thực hành'],'Kỹ thuật viên',
      'Xưởng chuẩn bị buổi làm quen với thiết bị cho cư dân mới. Bạn được giao sắp xếp phần thực hành đầu tiên.',
      ['Bàn tự thực hành','Trạm hướng dẫn theo cặp'],['Mỗi bàn có một bộ linh kiện và phiếu hướng dẫn đọc tại chỗ.','Người mới làm theo cặp và đổi vai qua từng trạm.']],
    laichau:['hills','Điểm gom rau vùng cao',['Sân bản','Điểm gom rau','Nhà sơ chế'],'Tổ vườn',
      'Mẻ rau sắp xuống chợ và các hộ có giờ giao khác nhau. Tổ vườn cần một cách tập kết gọn ở nhà sơ chế.',
      ['Kệ phân loại','Lịch gom cùng nhau'],['Rau được xếp theo loại trên các kệ có nhãn.','Các hộ dùng chung khung giờ để gom rau và chia chuyến.']],
    dienbien:['hills','Chuyến dạo qua thung lũng',['Nhà đón khách','Bàn thông tin','Điểm dừng thung lũng'],'Nhóm dẫn đường',
      'Nhóm dẫn đường muốn mở một chuyến dạo ngắn cho cư dân. Họ cần chọn cách để mọi người tìm được điểm dừng cuối.',
      ['Bảng chỉ đường tự xem','Đi bộ theo nhóm nhỏ'],['Các mốc nhận biết được đặt dọc tuyến đi bộ mô phỏng.','Nhóm dẫn đường chia khách thành nhóm nhỏ và hẹn tại điểm cuối.']],
    sonla:['hills','Đợt đóng gói trái cây',['Sân hợp tác xã','Bàn cân','Góc đóng gói'],'Tổ đóng gói',
      'Trái cây từ nhiều vườn được đưa về cùng lúc. Tổ đóng gói muốn rút ngắn thời gian tìm đúng lô.',
      ['Nhãn theo lô','Bàn kiểm tra đôi'],['Các thùng mang nhãn lô và được xếp theo thứ tự giao.','Hai người cùng kiểm tra thùng trước khi chuyển sang khu chờ.']],
    laocai:['hills','Gánh hàng lên chợ',['Cổng chợ','Bàn tiểu thương','Gian hàng miền núi'],'Đại diện tiểu thương',
      'Người mang hàng mới thường khó tìm chỗ bày. Chợ muốn thí điểm cách phân gian cho buổi họp tới.',
      ['Sơ đồ gian hàng','Điểm đón người bán'],['Sơ đồ gian hàng có chỗ trống được treo ở cổng chợ.','Một nhóm tiểu thương đón người bán mới và dẫn đến đúng gian.']],
    tuyenquang:['hills','Sân đọc dưới bóng cây',['Sân nhà văn hóa','Góc chuẩn bị','Vườn sinh hoạt'],'Tổ nhà văn hóa',
      'Nhà văn hóa có một lô sách và khoảng sân có bóng mát. Tổ dân cư nhờ bạn chọn hình thức mở sân.',
      ['Giá sách ngoài hiên','Buổi kể chuyện trong vườn'],['Một giá sách có chỗ ngồi được bố trí dưới mái hiên.','Các gia đình thay phiên đọc truyện ở góc vườn.']],
    caobang:['hills','Trạm dừng trên sườn đồi',['Nhà trực','Bàn kiểm tuyến','Trạm nghỉ'],'Tổ kiểm tuyến',
      'Lối dạo mô phỏng có một đoạn dốc. Tổ kiểm tuyến cần bố trí điểm nghỉ dễ nhận ra cho người đến lần đầu.',
      ['Biển chỉ điểm nghỉ','Nhóm hỗ trợ qua dốc'],['Mốc chỉ dẫn đặt trước đoạn dốc giúp khách chọn thời điểm nghỉ.','Một nhóm trực ở đoạn dốc và hẹn khách tại trạm nghỉ.']],
    langson:['hills','Sắp lối vào kho liên vùng',['Cổng tiếp nhận','Bàn giao nhận','Sân kho'],'Tổ giao nhận',
      'Hàng đến kho có giờ dỡ khác nhau. Tổ giao nhận muốn giảm việc hai chuyến chiếm cùng một vị trí.',
      ['Ô chờ đánh số','Lượt nhận theo giờ'],['Mỗi chuyến được chỉ một ô chờ ngay từ cổng vào.','Đầu mối từng nhóm báo giờ đến để kho sắp lượt dỡ.']],
    thainguyen:['works','Mở phòng thực hành',['Sân học viện','Bàn học cụ','Phòng xưởng'],'Nhóm hướng dẫn',
      'Học viện có vài bộ dụng cụ dùng chung. Nhóm hướng dẫn muốn mở phòng thực hành để nhiều người được thử.',
      ['Khay dụng cụ cá nhân','Luân phiên theo nhóm'],['Mỗi bàn có một khay nhỏ với bộ dụng cụ đã kiểm kê.','Các nhóm luân phiên giữa các trạm và bàn giao dụng cụ.']],
    phutho:['works','Giữ mẫu trong xưởng thủ công',['Sân xưởng','Bàn vật liệu','Tủ trưng bày'],'Thợ hướng dẫn',
      'Xưởng có nhiều mẫu từ các đợt thực hành. Thợ hướng dẫn muốn cư dân mới xem được cách từng mẫu được làm.',
      ['Tủ mẫu theo vật liệu','Buổi giới thiệu của thợ'],['Tủ mẫu sắp theo vật liệu và kèm các bước gia công.','Mỗi thợ phụ trách một góc và giải thích mẫu mình đã làm.']],
    hungyen:['works','Giao linh kiện đúng lượt',['Bãi nhận','Bàn lắp ráp','Khu bàn giao'],'Tổ chuyền lắp ráp',
      'Các khay linh kiện đang xếp lẫn ở bãi nhận. Tổ chuyền nhờ bạn thử cách đưa đúng khay về đúng bàn.',
      ['Mã màu khay','Điều phối theo bàn'],['Khay được gắn màu theo từng khu vực thao tác.','Một người ở mỗi bàn kiểm khay trước giờ bàn giao chung.']],
    ninhbinh:['hills','Điểm hẹn chân núi',['Nhà tiếp khách','Bàn chuẩn bị tour','Sân đón đoàn'],'Nhóm hướng dẫn',
      'Mọi người thường dừng ở nhiều vị trí khi chờ đoàn. Nhóm hướng dẫn cần một điểm hẹn dễ tìm trong cảnh mô phỏng.',
      ['Bảng hẹn cạnh ghế đá','Điểm tập trung có người trực'],['Bảng giờ đón đặt cạnh cụm ghế ở lối ra sân.','Người trực đón từng nhóm và báo khi cả đoàn đã đến.']],
    thanhhoa:['works','Xưởng mở cửa cuối tuần',['Cổng xưởng','Bàn an toàn','Khu giới thiệu'],'Tổ vận hành',
      'Xưởng chuẩn bị đón cư dân vào xem dây chuyền mô phỏng. Tổ vận hành muốn chọn một cách tổ chức buổi xem.',
      ['Góc quan sát tại chỗ','Tuyến tham quan theo lượt'],['Góc quan sát có các bảng mô tả từng khâu.','Tổ vận hành dẫn các nhóm qua từng điểm theo lịch định sẵn.']],
    nghean:['delta','Ngày gom nông sản',['Sân hợp tác xã','Điểm cân','Kho sơ chế'],'Tổ thu mua',
      'Một số hộ đưa nông sản tới sớm hơn xe chở hàng. Tổ thu mua cần phương án chờ ở khu sơ chế.',
      ['Kệ chờ theo loại','Tổ giao theo chuyến'],['Kệ chờ có nhãn cho từng loại hàng và lối đi rộng.','Các hộ nhập nhóm theo chuyến và cùng kiểm hàng trước khi đi.']],
    hatinh:['port','Lịch bốc dỡ tại cầu cảng',['Cổng cầu cảng','Bàn lịch xe','Điểm giao ca'],'Điều phối viên cầu cảng',
      'Hai tổ mô phỏng sắp giao ca gần giờ xe đến. Điều phối viên muốn chốt cách hẹn để cổng được thông thoáng.',
      ['Bảng lịch cạnh cổng','Đại diện ca liên lạc'],['Bảng lịch chỉ rõ lượt và vị trí chờ của từng xe.','Hai đại diện trao đổi trực tiếp khi lịch xe thay đổi.']],
    quangtri:['hills','Trạm nghỉ cho tuyến hàng',['Nhà trực tuyến','Bàn chuyển hàng','Vườn nghỉ'],'Tổ tuyến hàng',
      'Người tiếp hàng cần một chỗ dừng giữa các chuyến. Tổ tuyến muốn tận dụng vườn sát khu bàn giao.',
      ['Bàn nghỉ có mái','Điểm chia sẻ chuyến đi'],['Một bàn nghỉ có nước và ghế được đặt dưới mái che.','Tổ tuyến dùng vườn làm điểm hẹn để chia chuyến cho ngày sau.']],
    hue:['metro','Góc chuyện nghề ven sông',['Sân đón khách','Bàn nghệ nhân','Hiên ven sông'],'Người giữ mẫu nghề',
      'Nhóm làm nghề muốn đưa một số mẫu thủ công ra hiên trưng bày. Bạn giúp họ chọn cách kể câu chuyện của các mẫu.',
      ['Thẻ mô tả bên mẫu','Buổi trò chuyện với nhóm nghề'],['Mỗi mẫu có thẻ ngắn kể cách chuẩn bị và hoàn thiện.','Người xem ngồi thành vòng nhỏ để hỏi trực tiếp nhóm nghề.']],
    danang:['port','Lối dạo qua bến biển',['Quảng trường bến','Bàn tình nguyện','Lối dạo ven biển'],'Tổ môi trường',
      'Lối dạo mô phỏng thiếu một điểm dừng cho người đi bộ. Tổ môi trường nhờ bạn chọn cách đưa lối dạo vào sử dụng.',
      ['Ghế nghỉ có bóng mát','Buổi dọn lối dạo chung'],['Lối dạo có cụm ghế và biển chỉ nơi bỏ rác.','Các nhóm cùng dọn lối và chọn một ngày chăm sóc định kỳ.']],
    quangngai:['port','Đợt hàng tại kho ven biển',['Sân kho','Bàn kiểm hàng','Nhà giao nhận'],'Tổ kiểm hàng',
      'Kho có nhiều kiện chờ giao. Tổ kiểm hàng muốn giảm thời gian đi tìm kiện ở giờ đông.',
      ['Kệ theo tuyến','Nhóm bàn giao theo giờ'],['Kiện được đặt lên kệ có tên tuyến và giờ rời kho.','Các nhóm tới theo giờ và xác nhận từng kiện trước khi giao.']],
    gialai:['plateau','Chuyến gom hạt cao nguyên',['Sân hợp tác xã','Điểm phân loại','Kho hạt'],'Tổ phân loại',
      'Hợp tác xã nhận nhiều mẫu hạt cho một chuyến gom. Tổ phân loại nhờ bạn chuẩn bị cách theo dõi lô.',
      ['Khay ghi nguồn lô','Tổ đối chiếu tại bàn'],['Các khay có nhãn lô và được lưu theo thứ tự nhận.','Thành viên đối chiếu nhãn cùng người giao rồi xếp hàng vào kho.']],
    daklak:['plateau','Buổi thử mẻ rang',['Sân vườn','Bàn rang mẫu','Hiên thử mẻ'],'Thợ rang',
      'Nhóm xưởng đang so sánh hai mẻ rang thử. Bạn được nhờ chọn cách ghi lại ý kiến cho buổi thử.',
      ['Thẻ ghi hương vị','Bàn thử cùng cư dân'],['Mỗi người ghi cảm nhận lên thẻ đặt cạnh mẫu tương ứng.','Các nhóm thử lần lượt và tổng hợp khác biệt tại hiên.']],
    khanhhoa:['port','Trạm đón khách bên bãi',['Sân đón khách','Bàn hướng dẫn','Trạm ven bãi'],'Tổ đón khách',
      'Khách tới khu mô phỏng hay đi quá điểm hẹn. Tổ đón khách muốn làm rõ tuyến từ sân đón tới trạm ven bãi.',
      ['Cột mốc dọc lối','Điểm hẹn có tình nguyện viên'],['Cột mốc đặt sau mỗi đoạn rẽ đưa khách tới đúng trạm.','Tình nguyện viên đón từng nhóm ở sân và đưa ra trạm.']],
    lamdong:['plateau','Lịch chăm vườn nhà kính',['Cổng vườn','Bàn chăm cây','Nhà kính'],'Tổ vườn',
      'Vườn chuẩn bị bàn giao một luống cho cư dân chăm chung. Tổ vườn nhờ bạn thống nhất cách ghi lịch chăm.',
      ['Sổ theo từng luống','Nhóm trực vườn luân phiên'],['Mỗi luống có sổ để ghi ngày chăm và tình trạng cây.','Các nhóm chia lượt tưới và bàn giao việc còn dở.']],
    dongnai:['works','Điểm đón ca tại cụm xưởng',['Cổng cụm xưởng','Bàn điều độ','Sân đón ca'],'Tổ điều độ',
      'Nhiều nhóm mô phỏng tan ca cùng giờ. Tổ điều độ muốn chuyển điểm hẹn ra sân rộng hơn để giữ lối đi.',
      ['Vạch chờ theo ca','Nhóm đón ở từng cổng'],['Vạch chờ và bảng giờ giúp mỗi ca tìm được vị trí.','Đại diện từng ca đứng ở cổng hẹn và dẫn nhóm ra sân.']],
    saigon:['metro','Một buổi chợ khu phố',['Sân khu phố','Bàn tiểu thương','Gian sinh hoạt'],'Ban điều phối khu phố',
      'Khu phố muốn dành một góc chợ cho hàng đã qua sử dụng. Ban điều phối nhờ bạn chọn cách mở góc này.',
      ['Kệ tự xem','Buổi trao đổi theo bàn'],['Kệ phân đồ theo nhóm để cư dân ghé xem từng món.','Các bàn cho người mang đồ gặp và trao đổi trực tiếp.']],
    tayninh:['delta','Điểm cân tại sân gom',['Sân thu gom','Bàn cân','Nhà chờ'],'Tổ vận chuyển',
      'Xe tới nhận hàng khi sân còn nhiều bao chờ cân. Tổ vận chuyển cần một cách phân thứ tự dễ theo dõi.',
      ['Vạch lối cân','Chia lượt theo hộ'],['Vạch chỉ luồng đưa từng bao qua cân rồi đến chỗ chờ.','Các hộ chia lượt để cùng đưa hàng qua cân theo nhóm.']],
    dongthap:['delta','Ngày mở vườn bên kênh',['Sân vườn','Bàn chuẩn bị','Lối dạo bờ kênh'],'Tổ vườn cộng đồng',
      'Tổ vườn muốn mở luống mô phỏng cho người mới ghé thăm. Họ nhờ bạn chọn cách sắp xếp buổi đầu.',
      ['Phiếu tự khám phá','Nhóm chăm luống cùng nhau'],['Khách dùng phiếu để tìm từng luống và đọc ghi chú.','Mỗi nhóm nhận một luống và cùng hoàn thành lượt chăm đầu.']],
    vinhlong:['delta','Giao giỏ trái cây bên sông',['Sân vườn','Bàn xếp giỏ','Bến giao hàng'],'Nhóm gom giỏ',
      'Các giỏ chuẩn bị đem ra bến cần được phân lại theo chuyến. Nhóm gom giỏ muốn thử một cách kiểm nhanh.',
      ['Thẻ giỏ theo chuyến','Bàn giao hai đầu'],['Thẻ có màu riêng cho từng chuyến và được giữ đến bến.','Người xếp giỏ và người nhận cùng đếm tại bến trước khi đi.']],
    angiang:['delta','Sân dừng chân cạnh ruộng',['Nhà trực','Bàn cộng tác','Sân dừng chân'],'Tổ hướng dẫn',
      'Một lối dạo mô phỏng qua ruộng sắp được mở. Tổ hướng dẫn muốn bố trí chỗ nghỉ và cách đón nhóm đi chung.',
      ['Lều nghỉ có bảng tuyến','Buổi đi bộ theo tốp'],['Lều nghỉ có sơ đồ các điểm rẽ và ghế nhìn ra ruộng.','Tốp nhỏ khởi hành theo giờ và gặp lại ở sân cuối tuyến.']],
    cantho:['delta','Buổi giao hàng tại bến sông',['Sân bến','Bàn tiểu thương','Cầu giao hàng'],'Đại diện bến sông',
      'Bến muốn thử cách giao hàng gọn trước giờ sinh hoạt. Bạn được nhờ chốt phương án cho lượt sáng mai.',
      ['Biển bến theo tuyến','Tiểu thương chia ca'],['Mỗi tuyến có biển riêng ngay chỗ lên xuống để giảm hỏi đường.','Các nhóm tiểu thương chia ca và bàn giao mặt bến sau lượt của mình.']],
    camau:['delta','Kho mát cho chuyến hàng cuối',['Sân tiếp nhận','Bàn kiểm thùng','Kho mát'],'Tổ kho mát',
      'Chuyến hàng mô phỏng cần chờ thêm trước khi rời bến. Tổ kho mát muốn giữ đường vào kho thông thoáng.',
      ['Kệ thùng theo giờ','Tổ kiểm kho theo lượt'],['Các thùng lên kệ theo giờ xuất và để trống lối giữa.','Tổ kho nhận từng lượt và đối chiếu phiếu với người giao.']]
  };

  const profiles=Object.fromEntries(Object.entries(entries).map(([code,[setting,title,stops,role,brief,choices,results]])=>
    [code,{terrain:setting,title,stops,role,brief,choices,results}]));
  // Coordinates in city world units. Stop keys are also used by the quest RPC.
  const routes={
    hanoi:[[-7,0],[16,7],[-16,9]],
    haiphong:[[-8,-16],[8,16],[16,-8]],
    cantho:[[-16,23],[0,23],[16,23]],
    bacninh:[[8,-23],[24,-8],[8,-8]],
    ninhbinh:[[-24,8],[-8,23],[8,23]],
    hue:[[-8,8],[8,8],[0,23]],
    danang:[[-8,23],[8,8],[23,23]],
    lamdong:[[-24,-8],[-8,8],[-24,23]],
    saigon:[[-8,-8],[24,8],[8,23]],
    quangninh:[[-24,23],[0,23],[23,8]],
    laichau:[[-24,-16],[-8,-8],[-24,8]],
    dienbien:[[-24,16],[-8,0],[16,23]],
    sonla:[[-8,-23],[8,-8],[-16,8]],
    laocai:[[-24,0],[0,-8],[24,0]],
    tuyenquang:[[-24,-8],[-8,16],[8,8]],
    caobang:[[-16,23],[8,23],[24,8]],
    langson:[[24,-16],[8,-8],[24,16]],
    thainguyen:[[0,-23],[8,-8],[24,-16]],
    phutho:[[-16,-23],[8,-16],[24,0]],
    hungyen:[[24,-23],[8,0],[24,8]],
    thanhhoa:[[-8,-23],[16,-23],[24,0]],
    nghean:[[-24,8],[0,23],[24,8]],
    hatinh:[[-24,16],[8,23],[24,23]],
    quangtri:[[-24,-16],[0,-8],[24,-16]],
    quangngai:[[-16,23],[8,8],[24,23]],
    gialai:[[-24,-8],[0,-23],[24,-8]],
    daklak:[[-8,-23],[8,8],[-24,16]],
    khanhhoa:[[-24,23],[0,8],[24,23]],
    dongnai:[[8,-23],[24,-8],[24,16]],
    tayninh:[[-24,-23],[0,-8],[16,-23]],
    dongthap:[[-24,23],[-8,8],[8,23]],
    vinhlong:[[-16,8],[8,23],[24,8]],
    angiang:[[-24,0],[-8,23],[16,8]],
    camau:[[-24,23],[0,23],[24,23]]
  };
  const climates={
    redriver:{name:'Đồng bằng Sông Hồng',day:['#4f8ec4','#9ecce6','#f2ddb2'],night:['#0a132c','#182b4c','#2a3d58'],fogDay:.0022,fogNight:.0040,sun:'#ffdba4'},
    alpine:{name:'Núi cao Tây Bắc',day:['#4879ad','#9ac2db','#e1ebe8'],night:['#091228','#142642','#23364f'],fogDay:.0030,fogNight:.0048,sun:'#eef2dc'},
    northeast:{name:'Đông Bắc biên cương',day:['#4a84a8','#96c8d4','#dfead9'],night:['#09142b','#152b47','#243c54'],fogDay:.0028,fogNight:.0045,sun:'#f2e6c4'},
    coastal:{name:'Duyên hải biển xanh',day:['#2b83c6','#79c7eb','#e7f2df'],night:['#08142e','#12294e','#1e3e61'],fogDay:.0018,fogNight:.0036,sun:'#fff0c2'},
    imperial:{name:'Cố đô sông Hương',day:['#5d7fb8','#b4b7de','#f4d4b8'],night:['#12102c','#261e47','#3a2e54'],fogDay:.0025,fogNight:.0044,sun:'#f7c99b'},
    highland:{name:'Cao nguyên sương mù',day:['#3d76b3','#8ec4df','#e9dfc6'],night:['#0b152c','#172b47','#273a52'],fogDay:.0029,fogNight:.0046,sun:'#f8e4bc'},
    metro_south:{name:'Đô thị năng động phương Nam',day:['#348ad1','#87cef2','#f5e6c4'],night:['#091229','#16284d','#263c62'],fogDay:.0017,fogNight:.0034,sun:'#ffe8b2'},
    mekong:{name:'Miền Tây sông nước',day:['#3f94bf','#93d4d8','#f2e4ba'],night:['#091728','#143045','#244457'],fogDay:.0021,fogNight:.0039,sun:'#ffe6ad'}
  };

  const tradeRules={
    delta:{tag:'Vựa nông sản',workshopBps:9800,shipDiscountBps:0,civicBonusBps:0,careerBonusBps:0,color:'#58d68d',
      perk:'Xưởng nông sản ưu đãi -15% (0,98× giá tham chiếu), lý tưởng thu mua suất ăn và cung ứng liên vùng.'},
    plateau:{tag:'Cao nguyên đặc sản',workshopBps:10000,shipDiscountBps:0,civicBonusBps:500,careerBonusBps:0,color:'#f0b27a',
      perk:'Xưởng đặc sản ưu đãi -13% (1,00× giá tham chiếu) & cộng +5% thưởng công ích.'},
    works:{tag:'Cụm chế tạo',workshopBps:10200,shipDiscountBps:0,civicBonusBps:0,careerBonusBps:500,color:'#f4cc72',
      perk:'Xưởng công nghiệp ưu đãi -11% (1,02× giá tham chiếu) & cộng +5% thưởng việc chuyên môn.'},
    port:{tag:'Cửa ngõ cảng biển',workshopBps:11200,shipDiscountBps:4500,civicBonusBps:0,careerBonusBps:0,color:'#5ec8f2',
      perk:'Giảm 45% phí vận chuyển liên tỉnh khi mua hoặc bán hàng đi/đến cảng biển này.'},
    metro:{tag:'Đô thị trung tâm',workshopBps:11500,shipDiscountBps:0,civicBonusBps:0,careerBonusBps:1500,color:'#b49cff',
      perk:'Thưởng việc làm chuyên môn +15% và tập trung đông đảo cư dân NPC tiêu thụ hàng hóa.'},
    hills:{tag:'Miền núi sinh thái',workshopBps:10800,shipDiscountBps:0,civicBonusBps:2000,careerBonusBps:0,color:'#9be084',
      perk:'Thưởng việc làm công ích +20% và xưởng địa phương ưu đãi -6% (1,08× giá tham chiếu).'}
  };

  // [emoji, badge, specialty, cityStyle, flora, climate, souvenirCode, souvenirName, souvenirShape, souvenirColor, souvenirAccent, souvenirLore]
  const identityRows={
    hanoi:['🏛️','Thăng Long nghìn năm','Cốm làng Vòng · Văn hiến & Công nghệ','colonial','peach','redriver','hn_turtle','Mô hình Tháp Rùa','tower','#d9cdb2','#8a6a4a','Biểu tượng thanh bình giữa lòng Hồ Gươm của thủ đô nghìn năm.'],
    haiphong:['⚓','Thành phố Hoa Phượng Đỏ','Cảng biển quốc tế · Bánh đa cua','modern','flamboyant','coastal','hp_crane','Mô hình Cẩu cảng & Phượng Đỏ','crane','#e85a4f','#f1ab56','Sức sống sôi động của thành phố cảng rực đỏ sắc phượng hè.'],
    quangninh:['⛵','Kỳ quan Vịnh Hạ Long','Chả mực Hạ Long · Du lịch & Cảng biển','coastal','orchard','coastal','qn_junk','Thuyền buồm nâu Hạ Long','ship','#a85d38','#557064','Cánh buồm nâu lướt giữa những hòn đá vôi kỳ vĩ trên vịnh di sản.'],
    bacninh:['⚡','Thủ phủ Điện tử & Quan họ','Công nghệ cao · Dân ca Quan họ Kinh Bắc','industrial','orchard','redriver','bn_gate','Mô hình Cổng Quan họ & Chip','gate','#a83f2e','#46738c','Giao hòa giữa di sản Kinh Bắc và dây chuyền điện tử hiện đại.'],
    laichau:['🏔️','Cổng trời Ô Quy Hồ','Chè cổ thụ · Ruộng bậc thang vùng cao','highland','pine','alpine','lc_terrace','Mô hình Ruộng bậc thang','peak','#84a34f','#c4be5a','Những tầng ruộng vàng uốn lượn dưới mây đèo Ô Quy Hồ.'],
    dienbien:['🌸','Thung lũng Hoa Ban','Gạo Điện Biên · Di tích Mường Thanh','highland','ban','alpine','db_ban','Cúp Hoa Ban Mường Thanh','tower','#f3dce6','#b59352','Sắc hoa ban trắng hồng tỏa hương trên cánh đồng lịch sử.'],
    sonla:['🍵','Cao nguyên Mộc Châu','Chè Ô long · Hoa mận & Thủy điện','highland','ban','alpine','sl_tea','Ấm trà Mộc Châu','bud','#639e50','#f7eef2','Hương trà xanh cao nguyên giữa mùa hoa mận trắng tinh khôi.'],
    laocai:['🚠','Nóc nhà Fansipan','Thổ cẩm Sa Pa · Thương mại biên mậu','highland','pine','alpine','lc_fansipan','Chóp đồng Fansipan','peak','#4f6360','#e05842','Chóp đỉnh mây phủ ghi dấu bước chân chinh phục nóc nhà Đông Dương.'],
    tuyenquang:['🏮','Thủ đô Kháng chiến & Lễ hội','Cam sành Hàm Yên · Đèn lồng Thành Tuyên','highland','peach','northeast','tq_lantern','Đèn lồng Thành Tuyên','lantern','#e65c4f','#f2b749','Ánh đèn trung thu rực rỡ bên dòng sông Lô thơ mộng.'],
    caobang:['🌊','Non nước Thác Bản Giốc','Hạt dẻ Trùng Khánh · Công viên Địa chất','highland','peach','northeast','cb_falls','Tượng Thác Bản Giốc','waterfall','#39a3a8','#e4f6fa','Ba tầng thác trắng xóa đổ xuống dòng Quây Sơn xanh ngọc.'],
    langson:['⛩️','Xứ Lạng cửa ngõ biên mậu','Hoa hồi · Na Chi Lăng & Logistics','highland','peach','northeast','ls_arch','Cổng ải Xứ Lạng','gate','#2f6f78','#f09db2','Dấu ấn giao thương nhộn nhịp giữa núi đá và sắc đào biên cương.'],
    thainguyen:['🍃','Đệ nhất Danh trà','Trà Tân Cương · Công nghiệp & Giáo dục','industrial','orchard','northeast','tn_teapot','Chén trà xanh Tân Cương','bud','#4b8546','#e6ddc8','Vị chát dịu hậu ngọt làm nên danh tiếng đệ nhất danh trà.'],
    phutho:['🥁','Đất Tổ Vua Hùng','Cọ trung du · Bưởi Đoan Hùng & Thủ công','imperial','palm','redriver','pt_drum','Trống đồng Đất Tổ','drum','#c99a6b','#9e3c2c','Âm vang cội nguồn Lạc Việt giữa rừng cọ đồi chè trung du.'],
    hungyen:['🍯','Phố Hiến nhãn lồng','Nhãn lồng tiến vua · Công nghiệp phụ trợ','imperial','orchard','redriver','hy_bell','Mô hình Văn Miếu Xích Đằng','pagoda','#a34332','#d9a54a','Ký ức thương cảng Phố Hiến trù phú bên vườn nhãn lồng trĩu quả.'],
    ninhbinh:['🛶','Cố đô Hoa Lư · Tràng An','Cơm cháy Ninh Bình · Danh thắng Karst','imperial','peach','redriver','nb_karst','Thuyền nan Tràng An','peak','#2e8a88','#a15538','Non nước hữu tình nơi núi đá vôi soi bóng mặt sông xanh biếc.'],
    thanhhoa:['🏰','Xứ Thanh Thành Nhà Hồ','Nem chua · Di sản Đá xanh & Công nghiệp','industrial','orchard','redriver','th_citadel','Cổng đá Thành Nhà Hồ','gate','#788c82','#91a398','Ba vòm đá xanh vững chãi hơn sáu thế kỷ bên dòng sông Mã.'],
    nghean:['🌻','Xứ Nghệ sông Lam','Cam Vinh · Đồi hướng dương & Làng Sen','canal','orchard','coastal','na_sunflower','Đóa Hướng Dương & Sen Hồng','lotus','#f2c53d','#eb8da6','Sắc vàng rực rỡ của đất Nghệ hòa cùng hương sen quê hương.'],
    hatinh:['⛰️','Non Hồng sông La','Kẹo cu đơ · Cảng nước sâu Vũng Áng','coastal','orchard','coastal','ht_anchor','Mỏ neo Cảng Vũng Áng','crane','#476e85','#d99548','Cửa ngõ biển sâu dưới chân dãy Hồng Lĩnh chín mươi chín ngọn.'],
    quangtri:['🚩','Đất lửa & Điện gió','Tiêu Vĩnh Linh · Điện gió Hướng Hóa','highland','orchard','coastal','qt_flag','Kỳ đài Hiền Lương','flag','#d43f35','#2f7db8','Cánh quạt điện gió vươn cao trên mảnh đất kiên cường hòa bình.'],
    hue:['👑','Cố đô Di sản sông Hương','Áo dài & Thủ công mỹ nghệ · Ẩm thực Cung đình','imperial','peach','imperial','hu_pagoda','Tháp Phước Duyên Chùa Thiên Mụ','pagoda','#dca53a','#9e3b33','Bảy tầng tháp cổ soi bóng sông Hương trầm mặc nên thơ.'],
    danang:['🐉','Thành phố Cầu Rồng','Công nghệ xanh · Du lịch biển Mỹ Khê','modern','palm','coastal','dn_dragon','Mô hình Cầu Rồng vàng','bridge','#f0be42','#3390b0','Cây cầu biểu tượng vươn mình ra biển lớn của đô thị đáng sống.'],
    quangngai:['🗼','Đất Ấn Trà · Đảo Lý Sơn','Tỏi Lý Sơn · Bờ xe nước Trà Khúc','coastal','palm','coastal','qn_lighthouse','Hải đăng & Cổng Tò Vò','tower','#cf4b3c','#f0f2f0','Ngọn hải đăng sọc đỏ trắng dẫn lối tàu thuyền giữa biển đảo.'],
    gialai:['🏠','Biển Hồ & Nhà Rông','Hồ tiêu · Cà phê bazan & Văn hóa Cồng chiêng','plateau','pine','highland','gl_rong','Mô hình Nhà Rông Tây Nguyên','pagoda','#a8854f','#8f4d38','Mái nhà Rông cao vút như lưỡi rìu vươn lên trời xanh đại ngàn.'],
    daklak:['☕','Thủ phủ Cà phê Buôn Ma Thuột','Cà phê Robusta · Nhà dài Ê-đê & Thác Dray Nur','plateau','pine','highland','dl_coffee','Phin Cà phê Bazan','coffee','#593425','#a83b32','Hương cà phê rang đậm đà kết tinh từ đất đỏ bazan Tây Nguyên.'],
    khanhhoa:['🏖️','Xứ Trầm Biển Yến','Yến sào Khánh Hòa · Tháp Bà Ponagar','coastal','palm','coastal','kh_cham','Tháp gạch Chăm Ponagar','tower','#b85437','#3194b0','Kiến trúc gạch nung cổ kính tỏa sáng bên vịnh biển Nha Trang.'],
    lamdong:['🌲','Cao nguyên Hoa Đà Lạt','Hoa & Rau công nghệ cao · Trà Bảo Lộc','plateau','pine','highland','ld_artichoke','Nụ Atisô Quảng trường Lâm Viên','bud','#2f9b78','#e3b53c','Khối kính xanh ngọc biểu tượng giữa rừng thông sương sớm Đà Lạt.'],
    dongnai:['✈️','Cửa ngõ Công nghiệp & Hàng không','Bưởi Tân Triều · Logistics & Chế tạo','modern','orchard','metro_south','dn_tower','Tháp điều không Hoa Sen','tower','#4e8099','#f2f7fa','Đầu tàu công nghiệp và hạ tầng hàng không hiện đại Đông Nam Bộ.'],
    saigon:['🌆','Đô thị Năng động phương Nam','Tài chính · Thương mại & Sáng tạo','modern','flamboyant','metro_south','sg_clock','Tháp đồng hồ Bến Thành','tower','#b5523b','#4f83a8','Nhịp sống không ngủ của đầu tàu kinh tế sôi động nhất cả nước.'],
    tayninh:['🗻','Nóc nhà Nam Bộ Núi Bà Đen','Bánh tráng phơi sương · Nông công nghiệp','canal','orchard','metro_south','tn_peak','Mô hình Núi Bà Đen','peak','#4f7054','#e6b655','Ngọn núi thiêng sừng sững giữa đồng bằng nắng gió Đông Nam Bộ.'],
    dongthap:['🪷','Đất Sen Hồng Đồng Tháp Mười','Sen Tháp Mười · Làng hoa Sa Đéc','canal','mangrove','mekong','dt_lotus','Đài Sen Hồng Sa Đéc','lotus','#f28eb0','#3e8a52','Thuần khiết sắc sen hồng nở rộ trên vùng ngập nước trù phú.'],
    vinhlong:['🏺','Vương quốc Gốm đỏ Mang Thít','Trái cây miệt vườn · Gốm đỏ & Cầu Mỹ Thuận','canal','mangrove','mekong','vl_kiln','Lò gốm đỏ Mang Thít','kiln','#b85239','#d9c5a2','Những tháp lò gạch nung đỏ rực ven sông Cổ Chiên đầy tự hào.'],
    angiang:['🌴','Xứ Thốt Nốt & Thất Sơn','Đường thốt nốt · Làng bè Châu Đốc','canal','palm','mekong','ag_palm','Cây Thốt Nốt Bảy Núi','palm','#367847','#e3b344','Dáng thốt nốt vươn cao trên những thửa ruộng Tà Pạ xanh vàng.'],
    cantho:['🛶','Tây Đô Chợ Nổi Cái Răng','Gạo thơm · Chợ nổi & Thương mại ĐBSCL','canal','mangrove','mekong','ct_boat','Ghe hàng Chợ Nổi Cái Răng','ship','#875735','#d9b572','Cây bẹo treo đầy nông sản rộn rã mỗi sớm mai trên sông Hậu.'],
    camau:['🧭','Đất Mũi cực Nam Tổ quốc','Tôm cua sinh thái · Rừng ngập mặn U Minh','canal','mangrove','mekong','cm_prow','Mũi Tàu Đất Mũi Cà Mau','ship','#2f7a85','#f2c95c','Cánh buồm trắng căng gió tại tọa độ thiêng liêng cực Nam đất nước.']
  };

  const identities=Object.fromEntries(Object.entries(identityRows).map(([code,r])=>{
    const setting=Object.hasOwn(entries,code)?entries[code][0]:'metro';
    const trade=tradeRules[setting]||tradeRules.metro;
    return [code,{
      code,emoji:r[0],badge:r[1],specialty:r[2],cityStyle:r[3],flora:r[4],climate:r[5],
      sky:climates[r[5]]||climates.redriver,
      souvenir:{code:r[6],name:r[7],shape:r[8],color:r[9],accent:r[10],lore:r[11]},
      trade
    }];
  }));

  const milestones=[
    {count:5,title:'Lữ khách Lạc Việt',reward:2500,summary:'Hoàn thành 5 tỉnh thành · Thưởng CE$25 từ ngân khố'},
    {count:12,title:'Sứ giả Ba Miền',reward:6000,summary:'Hoàn thành 12 tỉnh thành · Thưởng CE$60 từ ngân khố'},
    {count:24,title:'Chủ nhân Hành trình Việt',reward:12000,summary:'Hoàn thành 24 tỉnh thành · Thưởng CE$120 từ ngân khố'},
    {count:34,title:'Huyền thoại Trống Đồng',reward:25000,summary:'Chinh phục đủ 34/34 tỉnh thành · Thưởng CE$250 & Danh hiệu tối thượng'}
  ];

  function sceneStops(code){
    if(!Object.hasOwn(routes,code))return [];
    return routes[code].map(([x,z],i)=>({
      key:['square','market','park'][i],name:profiles[code].stops[i],number:i+1,x,z
    }));
  }
  function identity(code){return Object.hasOwn(identities,code)?identities[code]:identities.hanoi;}
  function tradeAdvantage(code){return identity(code).trade;}
  return {sceneStops,sceneCodes:()=>Object.keys(routes),profile:code=>Object.hasOwn(profiles,code)?profiles[code]:null,
    style:code=>terrain[Object.hasOwn(profiles,code)?profiles[code].terrain:'metro'],
    identity,climates,tradeAdvantage,passportMilestones:()=>milestones};
})();
